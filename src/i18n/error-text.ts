import { errorCodeOf } from "@/api/errors";
import type { FieldCode } from "@/contracts/admin-v1";
import type { Messages } from "@/i18n/messages";

export function errorText(t: Messages, error: unknown): string {
  return t.errors.codes[errorCodeOf(error)];
}

export function fieldErrorText(t: Messages, code: FieldCode): string {
  return t.errors.fields[code];
}
