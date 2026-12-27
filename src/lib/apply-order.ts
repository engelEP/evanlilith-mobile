/**
 * The list in the wanted order. A reload may have changed it: what is gone
 * drops out, and what is new goes to the end.
 */
export function applyOrder<T extends { id: string }>(
  list: readonly T[],
  ids: readonly string[] | null,
): T[] {
  if (!ids) return [...list];
  const position = (item: T) => {
    const index = ids.indexOf(item.id);
    return index === -1 ? ids.length : index;
  };
  return [...list].sort((a, b) => position(a) - position(b));
}
