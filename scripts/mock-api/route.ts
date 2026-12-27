import type { z } from "zod";

import { ERROR_CODES, FIELD_CODES } from "../../src/contracts/admin-v1.ts";
import type { FieldCode } from "../../src/contracts/admin-v1.ts";

import { ApiError } from "./api-error.ts";
import { json } from "./http.ts";
import type { Reply } from "./http.ts";
import type { State } from "./state.ts";

export type Method = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

export interface RouteContext {
  state: State;
  /** The `[id]` of the path, in lowercase, or empty. */
  id: string;
  /** Where the client reached this server. */
  baseUrl: string;
}

export interface Route {
  method: Method;
  /** Below the base of the API. `:id` stands for one segment. */
  path: string;
  isPublic: boolean;
  run: (raw: unknown, context: RouteContext) => Reply;
}

interface RouteOptions<Body, Result> {
  method: Method;
  path: string;
  isPublic?: true;
  input: z.ZodType<Body>;
  output: z.ZodType<Result>;
  status?: number;
  handle: (context: RouteContext & { body: Body }) => Result;
}

function fieldCode(issue: z.core.$ZodIssue): FieldCode {
  if (issue.code === "too_big") {
    return FIELD_CODES.tooLong;
  }

  const isMissing =
    (issue.code === "invalid_type" && issue.input === undefined) ||
    issue.code === "too_small";

  return isMissing ? FIELD_CODES.required : FIELD_CODES.invalid;
}

/** The same mapping of zod issues to fields as the website. */
function validate<Body>(schema: z.ZodType<Body>, value: unknown): Body {
  const result = schema.safeParse(value, { reportInput: true });

  if (result.success) {
    return result.data;
  }

  const fields: Record<string, FieldCode> = {};

  for (const issue of result.error.issues) {
    if (issue.code === "unrecognized_keys") {
      for (const key of issue.keys) {
        fields[[...issue.path, key].join(".")] = FIELD_CODES.unknown;
      }
    } else if (issue.path.length > 0) {
      fields[issue.path.join(".")] ??= fieldCode(issue);
    }
  }

  throw new ApiError(
    ERROR_CODES.validationFailed,
    "Some fields are not valid.",
    fields,
  );
}

export function defineRoute<Body, Result>({
  method,
  path,
  isPublic,
  input,
  output,
  status = 200,
  handle,
}: RouteOptions<Body, Result>): Route {
  return {
    method,
    path,
    isPublic: isPublic === true,
    run(raw, context) {
      const result = handle({ ...context, body: validate(input, raw) });
      const checked = output.safeParse(result);

      if (!checked.success) {
        const issues = checked.error.issues
          .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
          .join("; ");

        console.error(
          `MOCK BUG: ${method} ${path} does not fit the contract: ${issues}`,
        );
        throw new ApiError(ERROR_CODES.unexpected, "The mock API has a bug.");
      }

      return json(checked.data, status);
    },
  };
}
