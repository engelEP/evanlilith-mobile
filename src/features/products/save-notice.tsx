import { Notice } from "@/components/notice";
import type { SaveFailure } from "@/features/products/product-handoff";
import { errorText } from "@/i18n/error-text";
import { useI18n } from "@/i18n/provider";

/** What happened to a save, next to its button. */
export function SaveNotice({ failure }: { failure: SaveFailure | null }) {
  const { t } = useI18n();
  if (!failure) return null;

  const title = {
    save: t.products.saveFailed,
    publishAfterCreate: t.products.publishFailed,
    publishUnknown: t.products.publishUnknown,
  }[failure.kind];

  return (
    <Notice tone="danger" title={title} text={errorText(t, failure.error)} />
  );
}
