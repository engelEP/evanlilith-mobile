import { QueryClient } from "@tanstack/react-query";

import { ApiError, CLIENT_ERROR_CODES } from "@/api/errors";

const MINUTE_MS = 60_000;
const DAY_MS = 24 * 60 * MINUTE_MS;

export const STALE_TIME_MS = MINUTE_MS;
export const PERSIST_MAX_AGE_MS = 30 * DAY_MS;
const MAX_RETRIES = 2;

export function shouldRetry(failures: number, error: unknown): boolean {
  if (failures >= MAX_RETRIES || !(error instanceof ApiError)) return false;
  return (
    error.code === CLIENT_ERROR_CODES.network ||
    error.code === CLIENT_ERROR_CODES.timeout ||
    (error.status ?? 0) >= 500
  );
}

export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: STALE_TIME_MS,
        // Never collected: the saved cache mirrors this one. A number of
        // days would also overflow the timer of JavaScript.
        gcTime: Infinity,
        retry: shouldRetry,
        // Offline, a query fails instead of waiting in silence.
        networkMode: "always",
        refetchOnReconnect: true,
      },
      // A save while offline fails at once, and only the user repeats it.
      mutations: { retry: false, networkMode: "always", gcTime: Infinity },
    },
  });
}

export const queryClient = createQueryClient();
