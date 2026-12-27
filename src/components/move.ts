/** A copy with the item at `from` now at `to`. Out of range changes nothing. */
export function move<T>(items: readonly T[], from: number, to: number): T[] {
  const next = [...items];
  if (from < 0 || from >= next.length || to < 0 || to >= next.length) {
    return next;
  }
  next.splice(to, 0, ...next.splice(from, 1));
  return next;
}
