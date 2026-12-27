import { ApiError, CLIENT_ERROR_CODES } from "@/api/errors";

export const DEFAULT_TIMEOUT_MS = 15_000;

interface SendOptions {
  timeoutMs?: number;
  signal?: AbortSignal;
}

export interface Answer {
  status: number;
  ok: boolean;
  /** `undefined` when the body is not JSON. */
  json: unknown;
}

export function abortError(): Error {
  const error = new Error("Aborted");
  error.name = "AbortError";
  return error;
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

/** `fetch` with a time limit that also covers reading the body. */
export async function send(
  url: string,
  init: RequestInit,
  { timeoutMs = DEFAULT_TIMEOUT_MS, signal }: SendOptions = {},
): Promise<Answer> {
  if (signal?.aborted) throw abortError();

  const controller = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);
  const onAbort = () => controller.abort();
  signal?.addEventListener("abort", onAbort);

  try {
    const response = await fetch(url, { ...init, signal: controller.signal });
    const text = await response.text();
    return {
      status: response.status,
      ok: response.ok,
      json: parseJson(text),
    };
  } catch {
    if (signal?.aborted) throw abortError();
    // The original error may name the address, so it is not kept.
    throw new ApiError(
      timedOut ? CLIENT_ERROR_CODES.timeout : CLIENT_ERROR_CODES.network,
    );
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", onAbort);
  }
}
