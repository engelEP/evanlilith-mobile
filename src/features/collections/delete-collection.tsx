import { useRef, useState } from "react";

import { useDeleteCategory } from "@/api/categories";
import { ApiError, errorCodeOf } from "@/api/errors";
import { Button } from "@/components/button";
import { ConfirmSheet } from "@/components/confirm-sheet";
import { Notice } from "@/components/notice";
import {
  ERROR_CODES,
  FIELD_CODES,
  type CategoryResponse,
} from "@/contracts/admin-v1";
import { errorText } from "@/i18n/error-text";
import { fill } from "@/i18n/fill";
import { useI18n } from "@/i18n/provider";

interface DeleteCollectionProps {
  category: CategoryResponse;
  disabled: boolean;
  onDeleted: () => void;
  onGone: () => void;
}

export function DeleteCollection({
  category,
  disabled,
  onDeleted,
  onGone,
}: DeleteCollectionProps) {
  const { t } = useI18n();
  const remove = useDeleteCategory();
  const busy = useRef(false);
  const [asked, setAsked] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [inUse, setInUse] = useState(false);
  const [failure, setFailure] = useState<unknown>(null);

  const count = category.productCount;
  const blocked = inUse || (asked && count > 0);

  function ask() {
    setFailure(null);
    setInUse(false);
    setAsked(true);
    if (count === 0) setConfirming(true);
  }

  function confirm() {
    if (busy.current) return;
    busy.current = true;
    remove.mutate(category.id, {
      onSuccess: onDeleted,
      onError: (error) => {
        setConfirming(false);
        if (
          error instanceof ApiError &&
          error.fields.id === FIELD_CODES.inUse
        ) {
          setInUse(true);
          // The hook loads the collections again, to say how many.
        } else if (errorCodeOf(error) === ERROR_CODES.notFound) {
          onGone();
        } else {
          setFailure(error);
        }
      },
      onSettled: () => {
        busy.current = false;
      },
    });
  }

  const blockedText =
    count === 0
      ? t.collections.blockedUnknown
      : count === 1
        ? t.collections.blockedOne
        : fill(t.collections.blockedMany, { count });

  return (
    <>
      {blocked && (
        <Notice
          tone="danger"
          title={t.collections.blockedTitle}
          text={blockedText}
        />
      )}
      {failure !== null && (
        <Notice
          tone="danger"
          title={t.collections.deleteFailed}
          text={errorText(t, failure)}
        />
      )}
      <Button
        variant="destructive"
        label={t.collections.delete}
        disabled={disabled}
        onPress={ask}
      />
      <ConfirmSheet
        // A count that arrives late closes the question.
        visible={confirming && !blocked}
        title={fill(t.collections.deleteTitle, { name: category.name.es })}
        text={t.collections.deleteText}
        confirmLabel={t.collections.deleteConfirm}
        destructive
        loading={remove.isPending}
        onConfirm={confirm}
        onCancel={() => setConfirming(false)}
      />
    </>
  );
}
