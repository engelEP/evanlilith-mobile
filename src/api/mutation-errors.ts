import type { QueryClient, QueryKey } from "@tanstack/react-query";

import { errorCodeOf } from "@/api/errors";
import { ERROR_CODES } from "@/contracts/admin-v1";

/** `CONFLICT` and `NOT_FOUND` on a write mean that what is shown is old. */
export function isStale(error: unknown): boolean {
  const code = errorCodeOf(error);
  return code === ERROR_CODES.conflict || code === ERROR_CODES.notFound;
}

export function reloadIfStale(
  client: QueryClient,
  queryKey: QueryKey,
  error: unknown,
): void {
  if (isStale(error)) void client.invalidateQueries({ queryKey });
}
