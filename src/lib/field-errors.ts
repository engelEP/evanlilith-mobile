import type { z } from "zod";

import { FIELD_CODES, type FieldCode } from "@/contracts/admin-v1";

function codeOf({ code, path }: z.core.$ZodIssue, input: unknown): FieldCode {
  if (code === "too_big") return FIELD_CODES.tooLong;
  const value = path.reduce<unknown>(
    (parent, key) =>
      typeof parent === "object" && parent !== null
        ? Reflect.get(parent, key)
        : undefined,
    input,
  );
  const empty =
    value === undefined ||
    value === null ||
    (typeof value === "string" && value.trim() === "") ||
    (Array.isArray(value) && value.length === 0);
  return empty ? FIELD_CODES.required : FIELD_CODES.invalid;
}

/**
 * What a schema of the contract refuses, by path such as `name.en`: the same
 * shape as the `fields` of an answer of the API, so a form shows both alike.
 */
export function fieldErrors(
  schema: z.ZodType,
  input: unknown,
): Record<string, FieldCode> {
  const result = schema.safeParse(input);
  if (result.success) return {};
  return Object.fromEntries(
    result.error.issues.map((issue) => [
      issue.path.join("."),
      codeOf(issue, input),
    ]),
  );
}
