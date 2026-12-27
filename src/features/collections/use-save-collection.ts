import { useRef, useState } from "react";
import type { UseFormReturn } from "react-hook-form";

import { useCreateCategory, useUpdateCategory } from "@/api/categories";
import { ApiError, errorCodeOf } from "@/api/errors";
import {
  ERROR_CODES,
  type CategoryCreate,
  type CategoryResponse,
} from "@/contracts/admin-v1";
import {
  collectionChanges,
  toFormErrors,
  validateCollection,
  type CollectionFormValues,
  type FormErrors,
} from "@/features/collections/collection-form";
import { useI18n } from "@/i18n/provider";

interface SaveOptions {
  category: CategoryResponse | null;
  initial: CollectionFormValues;
  form: UseFormReturn<CollectionFormValues>;
  onErrors: (errors: FormErrors) => void;
  onSaved: (message: string) => void;
  onGone: () => void;
}

export function useSaveCollection({
  category,
  initial,
  form,
  onErrors,
  onSaved,
  onGone,
}: SaveOptions) {
  const { t } = useI18n();
  const create = useCreateCategory();
  const update = useUpdateCategory();
  // A ref, because a second press can arrive before the button is disabled.
  const busy = useRef(false);
  const [saving, setSaving] = useState(false);
  const [failure, setFailure] = useState<unknown>(null);

  function start() {
    busy.current = true;
    setSaving(true);
  }

  function stop() {
    busy.current = false;
    setSaving(false);
  }

  function fail(error: unknown) {
    setFailure(error);
    if (error instanceof ApiError) onErrors(toFormErrors(error.fields));
  }

  function post(data: CategoryCreate) {
    start();
    // Without an answer it may exist: its `id` makes it safe to send again.
    create.mutate(
      { ...data, id: form.getValues("newId") ?? undefined },
      {
        onSuccess: () => onSaved(t.collections.created),
        onError: fail,
        onSettled: stop,
      },
    );
  }

  function patch(id: string, data: CategoryCreate) {
    const changes = collectionChanges(initial, data);
    if (!changes) {
      onSaved(t.collections.unchanged);
      return;
    }
    start();
    update.mutate(
      { id, changes },
      {
        onSuccess: () => onSaved(t.collections.saved),
        onError: (error) => {
          if (errorCodeOf(error) === ERROR_CODES.notFound) onGone();
          else fail(error);
        },
        onSettled: stop,
      },
    );
  }

  function save() {
    if (busy.current) return;
    const values = form.getValues();
    const result = validateCollection(values);
    setFailure(null);
    if (result.errors) {
      onErrors(result.errors);
      return;
    }
    onErrors({});
    if (category) {
      patch(category.id, result.data);
      return;
    }
    post(result.data);
  }

  return { save, saving, failure };
}
