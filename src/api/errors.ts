import {
  ERROR_CODES,
  type ErrorCode,
  type FieldCode,
} from "@/contracts/admin-v1";

/** Failures that the API cannot name, because its answer never arrived. */
export const CLIENT_ERROR_CODES = {
  network: "NETWORK",
  timeout: "TIMEOUT",
  invalidResponse: "INVALID_RESPONSE",
  invalidCredentials: "INVALID_CREDENTIALS",
  rateLimited: "RATE_LIMITED",
} as const;

export type ClientErrorCode =
  (typeof CLIENT_ERROR_CODES)[keyof typeof CLIENT_ERROR_CODES];

export type AppErrorCode = ErrorCode | ClientErrorCode;

interface ApiErrorOptions {
  status?: number;
  fields?: Record<string, FieldCode>;
}

/** The only error that a screen handles. It never carries a server message. */
export class ApiError extends Error {
  readonly code: AppErrorCode;
  /** Absent when no answer arrived. */
  readonly status: number | undefined;
  /** By path, such as `name.en`. */
  readonly fields: Record<string, FieldCode>;

  constructor(code: AppErrorCode, { status, fields }: ApiErrorOptions = {}) {
    super(code);
    this.name = "ApiError";
    this.code = code;
    this.status = status;
    this.fields = fields ?? {};
  }
}

/** Anything thrown, as a code that has a text in both languages. */
export function errorCodeOf(error: unknown): AppErrorCode {
  return error instanceof ApiError ? error.code : ERROR_CODES.unexpected;
}

const UNANSWERED: readonly AppErrorCode[] = [
  CLIENT_ERROR_CODES.network,
  CLIENT_ERROR_CODES.timeout,
  CLIENT_ERROR_CODES.invalidResponse,
];

/** Whether the server may have done what was asked, though no answer said so. */
export function isUnanswered(error: unknown): boolean {
  return UNANSWERED.includes(errorCodeOf(error));
}
