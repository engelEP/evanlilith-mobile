/** `/__mock`: failures on demand, to test the app. */
import type { IncomingMessage } from "node:http";

import { z } from "zod";

import { STATUS } from "./api-error.ts";
import { AUTH_BASE, authError } from "./auth.ts";
import type { Auth } from "./auth.ts";
import { html, json, parseJson, readBody } from "./http.ts";
import type { Reply } from "./http.ts";
import { API_BASE } from "./router.ts";
import type { State } from "./state.ts";
import { STORAGE_BASE, storageError } from "./storage.ts";

export const CONTROL_PATH = "/__mock";
const BODY_MAX_BYTES = 8 * 1024;
const LATENCY_MAX_MS = 120_000;

/* Which requests a rule is for, and how many of them. */
const target = {
  path: z.string().startsWith("/"),
  method: z.enum(["GET", "POST", "PUT", "PATCH", "DELETE"]).optional(),
  times: z.int().min(1).default(1),
};
const httpStatus = z.int().min(200).max(599);

const command = z.discriminatedUnion("action", [
  z.strictObject({
    action: z.literal("latency"),
    ms: z.int().min(0).max(LATENCY_MAX_MS),
  }),
  z.strictObject({
    action: z.literal("fail"),
    ...target,
    status: httpStatus.default(500),
    code: z.string().optional(),
  }),
  z.strictObject({
    action: z.literal("html"),
    ...target,
    status: httpStatus.default(200),
  }),
  z.strictObject({ action: z.literal("drop"), ...target }),
  z.strictObject({ action: z.literal("expire-access-tokens") }),
  z.strictObject({ action: z.literal("revoke-refresh-tokens") }),
  z.strictObject({ action: z.literal("clear") }),
  z.strictObject({ action: z.literal("reset") }),
]);

type Command = z.infer<typeof command>;
type Fault = Extract<Command, { action: "fail" | "html" | "drop" }>;

export interface Controls {
  latencyMs: number;
  faults: Fault[];
}

export function noControls(): Controls {
  return { latencyMs: 0, faults: [] };
}

/** A path matches itself and what is below it, with or without the API base. */
function matches(fault: Fault, method: string, pathname: string): boolean {
  const prefix = fault.path.replace(/\/$/, "");

  return (
    (!fault.method || fault.method === method) &&
    [prefix, `${API_BASE}${prefix}`].some(
      (item) => pathname === item || pathname.startsWith(`${item}/`),
    )
  );
}

function failure(status: number, code: string | undefined, pathname: string) {
  if (pathname.startsWith(AUTH_BASE)) {
    return authError(status, code ?? "unexpected_failure", "Mock failure");
  }

  if (pathname.startsWith(STORAGE_BASE)) {
    return storageError(status, code ?? "InternalError", "Mock failure");
  }

  const known = Object.entries(STATUS).find(([, value]) => value === status);

  return json(
    {
      error: {
        code: code ?? known?.[0] ?? "UNEXPECTED",
        message: "Mock failure.",
      },
    },
    status,
  );
}

/** Uses up one matching fault: its answer, or `drop`. */
export function takeFault(
  controls: Controls,
  method: string,
  pathname: string,
): Reply | "drop" | undefined {
  const fault = controls.faults.find((item) => matches(item, method, pathname));

  if (!fault) {
    return undefined;
  }

  fault.times -= 1;
  controls.faults = controls.faults.filter((item) => item.times > 0);

  switch (fault.action) {
    case "drop":
      return "drop";
    case "html":
      return html(fault.status);
    case "fail":
      return failure(fault.status, fault.code, pathname);
  }
}

interface Mock {
  auth: Auth;
  controls: Controls;
  state: State;
  reset: () => void;
}

export async function handleControl(
  request: IncomingMessage,
  mock: Mock,
): Promise<Reply> {
  const { auth, controls, state } = mock;

  if (request.method === "GET") {
    return json({
      latencyMs: controls.latencyMs,
      faults: controls.faults,
      sessions: auth.countSessions(),
      products: state.products.map(({ id, name, status }) => ({
        id,
        name: name.es,
        status,
      })),
      categories: state.categories.length,
      photos: state.photos.length,
      gallery: state.gallery.length,
    });
  }

  const data = await readBody(request, BODY_MAX_BYTES);
  const parsed = command.safeParse(data && parseJson(data)?.value);

  if (request.method !== "POST" || !parsed.success) {
    return json(
      { error: parsed.success ? "Use GET or POST" : parsed.error.issues },
      400,
    );
  }

  const order = parsed.data;

  switch (order.action) {
    case "latency":
      controls.latencyMs = order.ms;
      break;
    case "fail":
    case "html":
    case "drop":
      controls.faults.push(order);
      break;
    case "expire-access-tokens":
      auth.expireAccessTokens();
      break;
    case "revoke-refresh-tokens":
      auth.revokeRefreshTokens();
      break;
    case "clear":
      Object.assign(controls, noControls());
      break;
    case "reset":
      mock.reset();
      break;
  }

  return json({ ok: true });
}
