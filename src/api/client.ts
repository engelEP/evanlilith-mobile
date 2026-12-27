import { z } from "zod";

import { ApiError, CLIENT_ERROR_CODES } from "@/api/errors";
import { abortError, send, type Answer } from "@/api/http";
import { env } from "@/config/env";
import {
  ERROR_CODES,
  FIELD_CODES,
  type ErrorCode,
  type FieldCode,
} from "@/contracts/admin-v1";

export type EndedReason = "expired" | "forbidden";

export interface TokenSource {
  /** A usable access token, refreshed first when needed. */
  getAccessToken(): Promise<string>;
  /** Called after a 401 with the refused token. */
  refresh(refusedToken: string): Promise<string>;
  endSession(reason: EndedReason): Promise<void>;
}

export interface RequestOptions {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  path: string;
  body?: unknown;
  query?: Record<string, string | undefined>;
  timeoutMs?: number;
  signal?: AbortSignal;
  /** Without a session: only `GET /config`. */
  anonymous?: boolean;
}

let tokenSource: TokenSource | null = null;

export function setTokenSource(source: TokenSource | null): void {
  tokenSource = source;
}

const errorBody = z.object({
  error: z.object({
    code: z.string(),
    fields: z.record(z.string(), z.string()).optional(),
  }),
});

const errorCode: z.ZodType<ErrorCode> = z.enum(ERROR_CODES);
const fieldCode: z.ZodType<FieldCode> = z.enum(FIELD_CODES);

function toApiError({ status, json }: Answer): ApiError {
  const body = errorBody.safeParse(json);
  if (!body.success) {
    return new ApiError(CLIENT_ERROR_CODES.invalidResponse, { status });
  }
  const { code, fields = {} } = body.data.error;
  return new ApiError(errorCode.catch(ERROR_CODES.unexpected).parse(code), {
    status,
    fields: Object.fromEntries(
      Object.entries(fields).map(([path, value]) => [
        path,
        // An unknown field code still marks its field.
        fieldCode.catch(FIELD_CODES.invalid).parse(value),
      ]),
    ),
  });
}

function addressOf({ path, query = {} }: RequestOptions): string {
  const search = Object.entries(query)
    .flatMap(([key, value]) =>
      value === undefined
        ? []
        : [`${encodeURIComponent(key)}=${encodeURIComponent(value)}`],
    )
    .join("&");
  return `${env.apiUrl}${path}${search ? `?${search}` : ""}`;
}

function attempt(options: RequestOptions, token?: string): Promise<Answer> {
  const { method = "GET", body, timeoutMs, signal } = options;
  const headers: Record<string, string> = { Accept: "application/json" };
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (token) headers.Authorization = `Bearer ${token}`;
  return send(
    addressOf(options),
    {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    },
    { timeoutMs, signal },
  );
}

async function authorized(options: RequestOptions): Promise<Answer> {
  const source = tokenSource;
  if (!source) throw new ApiError(ERROR_CODES.unauthenticated);

  const token = await source.getAccessToken();
  if (options.signal?.aborted) throw abortError();
  const first = await attempt(options, token);
  if (first.status !== 401) return first;

  const second = await attempt(options, await source.refresh(token));
  if (second.status === 401) await source.endSession("expired");
  return second;
}

/** The only way to call the admin API. */
export async function request<T>(
  schema: z.ZodType<T>,
  options: RequestOptions,
): Promise<T> {
  const answer = options.anonymous
    ? await attempt(options)
    : await authorized(options);

  if (!answer.ok) {
    const error = toApiError(answer);
    if (error.code === ERROR_CODES.forbidden) {
      await tokenSource?.endSession("forbidden");
    }
    throw error;
  }

  const result = schema.safeParse(answer.json);
  if (!result.success) {
    throw new ApiError(CLIENT_ERROR_CODES.invalidResponse, {
      status: answer.status,
    });
  }
  return result.data;
}
