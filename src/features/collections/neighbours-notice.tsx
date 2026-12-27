import { Notice } from "@/components/notice";
import type { CategoryResponse } from "@/contracts/admin-v1";
import { sameColorPairs } from "@/features/collections/same-color-neighbours";
import { fill } from "@/i18n/fill";
import { useI18n } from "@/i18n/provider";

/** A gentle warning, or nothing. It never blocks. */
export function NeighboursNotice({
  categories,
}: {
  categories: readonly CategoryResponse[];
}) {
  const { t } = useI18n();
  const pairs = sameColorPairs(categories);
  if (pairs.length === 0) return null;
  return (
    <Notice
      tone="info"
      title={t.collections.sameColorTitle}
      text={pairs
        .map(([first, second]) =>
          fill(t.collections.sameColorPair, {
            first: first.name.es,
            second: second.name.es,
          }),
        )
        .join(" ")}
    />
  );
}
