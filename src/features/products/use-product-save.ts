import { router } from "expo-router";
import { useEffect, useRef, useState } from "react";
import type { UseFormReturn } from "react-hook-form";

import { ApiError, errorCodeOf, isUnanswered } from "@/api/errors";
import { useCreateProduct, useUpdateProduct } from "@/api/products";
import { useMessage } from "@/components/message-provider";
import { productRoute } from "@/constants/routes";
import {
  ERROR_CODES,
  productCreate,
  productUpdate,
  type ProductResponse,
} from "@/contracts/admin-v1";
import {
  missingToPublish,
  NESTED_FIELDS,
  toFieldErrors,
  toPayload,
  type FieldErrors,
  type FieldPath,
  type ProductFormValues,
} from "@/features/products/product-form";
import {
  dropHandoff,
  leaveHandoff,
  readHandoff,
  type SaveFailure,
} from "@/features/products/product-handoff";
import { STATUS } from "@/features/products/product-status";
import { useI18n } from "@/i18n/provider";
import { changedFields, isEqual } from "@/lib/changed-fields";
import { fieldErrors } from "@/lib/field-errors";

export type SaveAction = "save" | "publish" | "unpublish" | "archive";

const TARGET_STATUS = {
  save: undefined,
  publish: STATUS.published,
  unpublish: STATUS.draft,
  archive: STATUS.archived,
} as const;

const serverErrors = (error: unknown): FieldErrors =>
  error instanceof ApiError ? toFieldErrors(error.fields) : {};

interface ProductSaveOptions {
  /** `undefined` for one that does not exist yet. */
  product: ProductResponse | undefined;
  form: UseFormReturn<ProductFormValues>;
  /** What the server holds, as the form had it. */
  baseline: ProductFormValues;
  /** Takes what the server saved as the new starting point. */
  onSaved: (product: ProductResponse) => void;
  onGone: () => void;
  onInvalid: (errors: FieldErrors) => void;
  /** Reads the product again. */
  reload: () => Promise<unknown>;
  clearDraft: () => void;
  allowLeave: () => void;
}

export function useProductSave({
  product,
  form,
  baseline,
  onSaved,
  onGone,
  onInvalid,
  reload,
  clearDraft,
  allowLeave,
}: ProductSaveOptions) {
  const { t } = useI18n();
  const { showMessage } = useMessage();
  const create = useCreateProduct();
  const update = useUpdateProduct();
  const [handoff] = useState(() =>
    product ? readHandoff(product.id) : undefined,
  );
  const [errors, setErrors] = useState<FieldErrors>(() =>
    handoff && "errors" in handoff ? handoff.errors : {},
  );
  const [failure, setFailure] = useState<SaveFailure | null>(() =>
    handoff && "failure" in handoff ? handoff.failure : null,
  );
  const [published, setPublished] = useState(
    () => handoff !== undefined && "published" in handoff,
  );
  const [saving, setSaving] = useState<SaveAction | null>(null);
  const busy = useRef(false);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const handoffId = handoff ? product?.id : undefined;
  const statusUnknown =
    handoff !== undefined &&
    "failure" in handoff &&
    handoff.failure.kind === "publishUnknown";
  useEffect(() => {
    if (!handoffId) return;
    dropHandoff(handoffId);
    // The publish answer was lost: the status shown may be old.
    if (statusUnknown) void reload();
  }, [handoffId, statusUnknown, reload]);

  function reject(next: FieldErrors) {
    setErrors(next);
    onInvalid(next);
  }

  function open(id: string) {
    allowLeave();
    router.replace(productRoute(id));
  }

  async function createNew(action: SaveAction) {
    const values = form.getValues();
    const publishing = action === "publish";
    const candidate = { ...toPayload(values), id: values.newId ?? undefined };
    const invalid = toFieldErrors({
      ...fieldErrors(productCreate, candidate),
      ...(publishing ? missingToPublish(values) : {}),
    });
    if (Object.keys(invalid).length > 0) return reject(invalid);

    let created: ProductResponse;
    try {
      created = await create.mutateAsync(productCreate.parse(candidate));
    } catch (error) {
      // Without an answer it may exist: its `id` makes it safe to send again.
      setFailure({ kind: "save", error });
      reject(serverErrors(error));
      return;
    }
    // It exists now: nothing of this form may create it again.
    clearDraft();

    if (publishing) {
      try {
        await update.mutateAsync({
          id: created.id,
          changes: { status: STATUS.published },
        });
        leaveHandoff(created.id, { published: true });
      } catch (error) {
        leaveHandoff(created.id, {
          failure: {
            kind: isUnanswered(error) ? "publishUnknown" : "publishAfterCreate",
            error,
          },
          errors: serverErrors(error),
        });
      }
    } else {
      showMessage(t.products.savedDraft);
    }
    // Someone who left in the meantime is not taken back.
    if (mounted.current) open(created.id);
  }

  async function change(current: ProductResponse, action: SaveAction) {
    const values = form.getValues();
    const status = TARGET_STATUS[action];
    const changes = changedFields(
      toPayload(baseline),
      toPayload(values),
      NESTED_FIELDS,
    );
    if (status === undefined && isEqual(changes, {})) {
      showMessage(t.products.noChanges);
      return;
    }
    const candidate = { ...changes, ...(status && { status }) };
    const complete = (status ?? current.status) === STATUS.published;
    const invalid = toFieldErrors({
      ...fieldErrors(productUpdate, candidate),
      ...(complete ? missingToPublish(values) : {}),
    });
    if (Object.keys(invalid).length > 0) return reject(invalid);

    try {
      const saved = await update.mutateAsync({
        id: current.id,
        changes: productUpdate.parse(candidate),
      });
      onSaved(saved);
      clearDraft();
      if (action === "publish") {
        setPublished(true);
      } else {
        showMessage(
          {
            save: t.products.savedChanges,
            unpublish: t.products.movedToDraft,
            archive: t.products.archived,
          }[action],
        );
      }
    } catch (error) {
      if (errorCodeOf(error) === ERROR_CODES.notFound) return onGone();
      setFailure({ kind: "save", error });
      reject(serverErrors(error));
    }
  }

  async function run(action: SaveAction) {
    if (busy.current) return;
    busy.current = true;
    setSaving(action);
    setErrors({});
    setFailure(null);
    setPublished(false);
    try {
      await (product ? change(product, action) : createNew(action));
    } finally {
      busy.current = false;
      setSaving(null);
    }
  }

  /** Editing a field clears its error. */
  function clearErrors(...paths: FieldPath[]) {
    setErrors((current) => {
      const next = { ...current };
      for (const path of paths) delete next[path];
      return next;
    });
  }

  return {
    run,
    saving,
    errors,
    clearErrors,
    failure,
    published,
  };
}
