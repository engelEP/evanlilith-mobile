export type Changes<T, K extends keyof T> = {
  [P in keyof T]?: P extends K ? Partial<T[P]> : T[P];
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Deep equality of form values. An `undefined` key equals an absent one. */
export function isEqual(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (Array.isArray(a) && Array.isArray(b)) {
    return a.length === b.length && a.every((item, i) => isEqual(item, b[i]));
  }
  if (!isRecord(a) || !isRecord(b)) return false;
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  return [...keys].every((key) => isEqual(a[key], b[key]));
}

function differences(
  initial: Record<string, unknown>,
  current: Record<string, unknown>,
  nested: readonly PropertyKey[],
): Record<string, unknown> {
  const entries = Object.entries(current).flatMap(([key, value]) => {
    const before = initial[key];
    if (isEqual(before, value)) return [];
    if (nested.includes(key) && isRecord(before) && isRecord(value)) {
      return [[key, differences(before, value, [])]];
    }
    return [[key, value]];
  });
  return Object.fromEntries(entries);
}

/**
 * Only what differs, for a PATCH. Keys listed in `nested` are compared one level
 * deeper, because the API accepts them partially; the others are sent whole.
 * Products: `["name", "description"]`. Settings: `["contact", "texts"]`.
 * Collections and photo texts: none.
 */
export function changedFields<T extends object, K extends keyof T = never>(
  initial: T,
  current: T,
  nested?: readonly K[],
): Changes<T, K>;
export function changedFields(
  initial: Record<string, unknown>,
  current: Record<string, unknown>,
  nested: readonly string[] = [],
): Record<string, unknown> {
  return differences(initial, current, nested);
}
