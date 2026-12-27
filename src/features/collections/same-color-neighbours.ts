import type { CategoryResponse } from "@/contracts/admin-v1";

type Themed = Pick<CategoryResponse, "id" | "theme">;

/** Every pair of consecutive collections with the same color. */
export function sameColorPairs<T extends Themed>(list: readonly T[]): [T, T][] {
  return list.flatMap((item, index): [T, T][] => {
    const next = list[index + 1];
    return next && next.theme === item.theme ? [[item, next]] : [];
  });
}

/**
 * The neighbours that have `theme`, for the collection `id` of the list. One
 * that is not in it is new, and goes to the end.
 */
export function sameColorNeighbours<T extends Themed>(
  list: readonly T[],
  id: string,
  theme: Themed["theme"],
): T[] {
  const found = list.findIndex((item) => item.id === id);
  const index = found === -1 ? list.length : found;
  return [list[index - 1], list[index + 1]].filter(
    (item): item is T => item !== undefined && item.theme === theme,
  );
}
