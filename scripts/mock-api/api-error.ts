import {
  ERROR_CODES,
  type ErrorCode,
  type ErrorResponse,
  type FieldCode,
} from "../../src/contracts/admin-v1.ts";

export const STATUS: Record<ErrorCode, number> = {
  [ERROR_CODES.invalidJson]: 400,
  [ERROR_CODES.validationFailed]: 400,
  [ERROR_CODES.unauthenticated]: 401,
  [ERROR_CODES.forbidden]: 403,
  [ERROR_CODES.notFound]: 404,
  [ERROR_CODES.notPublishable]: 409,
  [ERROR_CODES.conflict]: 409,
  [ERROR_CODES.tooLarge]: 413,
  [ERROR_CODES.unsupportedMediaType]: 415,
  [ERROR_CODES.unexpected]: 500,
  [ERROR_CODES.cmsDisabled]: 503,
  [ERROR_CODES.authUnavailable]: 503,
  [ERROR_CODES.storageUnavailable]: 503,
};

export class ApiError extends Error {
  readonly code: ErrorCode;
  readonly status: number;
  readonly fields: Record<string, FieldCode> | undefined;

  constructor(
    code: ErrorCode,
    message: string,
    fields?: Record<string, FieldCode>,
  ) {
    super(message);
    this.code = code;
    this.status = STATUS[code];
    this.fields = fields;
  }

  toResponse(): ErrorResponse {
    return {
      error: {
        code: this.code,
        message: this.message,
        ...(this.fields && { fields: this.fields }),
      },
    };
  }
}

export function notFound(): ApiError {
  return new ApiError(ERROR_CODES.notFound, "Not found.");
}
