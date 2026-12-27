import { useState } from "react";

import { Button } from "@/components/button";
import { ConfirmSheet } from "@/components/confirm-sheet";
import { STATUS, type ProductStatus } from "@/features/products/product-status";
import type { SaveAction } from "@/features/products/use-product-save";
import { useI18n } from "@/i18n/provider";

interface ActionsProps {
  /** `undefined` for a product that does not exist yet. */
  status: ProductStatus | undefined;
  saving: SaveAction | null;
  onAction: (action: SaveAction) => void;
}

/** At the bottom of the screen: the one main action, and saving for later. */
export function MainActions({ status, saving, onAction }: ActionsProps) {
  const { t } = useI18n();
  const busy = saving !== null;

  if (status === STATUS.published) {
    return (
      <Button
        label={t.products.saveChanges}
        loading={saving === "save"}
        disabled={busy && saving !== "save"}
        onPress={() => onAction("save")}
      />
    );
  }

  const archived = status === STATUS.archived;
  return (
    <>
      <Button
        label={archived ? t.products.republish : t.products.publish}
        loading={saving === "publish"}
        disabled={busy && saving !== "publish"}
        onPress={() => onAction("publish")}
      />
      <Button
        variant="text"
        label={archived ? t.products.saveChanges : t.products.saveDraft}
        loading={saving === "save"}
        disabled={busy && saving !== "save"}
        onPress={() => onAction("save")}
      />
    </>
  );
}

/** At the end of the form: changes of status that are seldom wanted. */
export function StatusActions({ status, saving, onAction }: ActionsProps) {
  const { t } = useI18n();
  const [confirming, setConfirming] = useState(false);
  if (status === undefined) return null;
  const busy = saving !== null;

  return (
    <>
      {status !== STATUS.draft && (
        <Button
          variant="secondary"
          label={
            status === STATUS.published
              ? t.products.unpublish
              : t.products.toDraft
          }
          loading={saving === "unpublish"}
          disabled={busy && saving !== "unpublish"}
          onPress={() => onAction("unpublish")}
        />
      )}
      {status !== STATUS.archived && (
        <Button
          variant="destructive"
          label={t.products.archive}
          loading={saving === "archive"}
          disabled={busy && saving !== "archive"}
          onPress={() => setConfirming(true)}
        />
      )}
      <ConfirmSheet
        visible={confirming}
        title={t.products.archiveTitle}
        text={t.products.archiveText}
        confirmLabel={t.products.archive}
        destructive
        onCancel={() => setConfirming(false)}
        onConfirm={() => {
          setConfirming(false);
          onAction("archive");
        }}
      />
    </>
  );
}
