/** A small fake of Supabase Auth, with sessions kept in memory. */
import { randomBytes, randomUUID } from "node:crypto";
import type { IncomingMessage } from "node:http";

import { z } from "zod";

import { ACCOUNTS, PUBLISHABLE_KEY } from "./accounts.ts";
import { json, parseJson, readBody } from "./http.ts";
import type { Reply } from "./http.ts";

export const AUTH_BASE = "/auth/v1";
const BODY_MAX_BYTES = 8 * 1024;
const BEARER = /^Bearer ([\w-]+\.[\w-]+\.[\w-]+)$/i;

const passwordGrant = z.object({ email: z.string(), password: z.string() });
const refreshGrant = z.object({ refresh_token: z.string() });

interface Session {
  id: string;
  userId: string;
  email: string;
}

export interface Auth {
  handle: (request: IncomingMessage, url: URL) => Promise<Reply>;
  /** The account of a valid access token. */
  userOf: (authorization: string | undefined) => string | undefined;
  expireAccessTokens: () => void;
  revokeRefreshTokens: () => void;
  countSessions: () => number;
}

/** Errors in the shape of GoTrue. */
export function authError(status: number, errorCode: string, msg: string) {
  return json({ code: status, error_code: errorCode, msg }, status);
}

const encode = (value: object) =>
  Buffer.from(JSON.stringify(value)).toString("base64url");

export function createAuth(tokenSeconds: number): Auth {
  const access = new Map<string, { sessionId: string; expiresAt: number }>();
  const refresh = new Map<string, { sessionId: string; used: boolean }>();
  /* A token stays valid for the API after sign out, as a real JWT does. */
  const accounts = new Map<string, string>();
  const sessions = new Map<string, Session>();

  function issue(session: Session): Reply {
    const expiresAt = Date.now() + tokenSeconds * 1000;
    const exp = Math.floor(expiresAt / 1000);
    const accessToken = [
      encode({ alg: "none", typ: "JWT" }),
      encode({ sub: session.userId, role: "authenticated", exp }),
      randomBytes(32).toString("base64url"),
    ].join(".");
    const refreshToken = randomBytes(18).toString("base64url");

    access.set(accessToken, { sessionId: session.id, expiresAt });
    accounts.set(session.id, session.userId);
    refresh.set(refreshToken, { sessionId: session.id, used: false });

    return json({
      access_token: accessToken,
      token_type: "bearer",
      expires_in: tokenSeconds,
      expires_at: exp,
      refresh_token: refreshToken,
      user: { id: session.userId, email: session.email },
    });
  }

  function validToken(authorization: string | undefined) {
    const token = BEARER.exec(authorization ?? "")?.[1];
    const found = token ? access.get(token) : undefined;

    return found && found.expiresAt > Date.now() ? found : undefined;
  }

  function signIn(body: unknown): Reply {
    const parsed = passwordGrant.safeParse(body);
    const account =
      parsed.success &&
      ACCOUNTS.find(
        ({ email, password }) =>
          email === parsed.data.email.toLowerCase() &&
          password === parsed.data.password,
      );

    if (!account) {
      return authError(400, "invalid_credentials", "Invalid login credentials");
    }

    const session = {
      id: randomUUID(),
      userId: account.id,
      email: account.email,
    };
    sessions.set(session.id, session);

    return issue(session);
  }

  function renew(body: unknown): Reply {
    const parsed = refreshGrant.safeParse(body);
    const found = parsed.success
      ? refresh.get(parsed.data.refresh_token)
      : undefined;
    const session = found && sessions.get(found.sessionId);

    if (!found || !session) {
      return authError(
        400,
        "refresh_token_not_found",
        "Invalid Refresh Token: Refresh Token Not Found",
      );
    }

    if (found.used) {
      // Reuse looks like theft: the whole session ends.
      sessions.delete(session.id);

      return authError(
        400,
        "refresh_token_already_used",
        "Invalid Refresh Token: Already Used",
      );
    }

    found.used = true;

    return issue(session);
  }

  function logout(request: IncomingMessage, url: URL): Reply {
    const found = validToken(request.headers.authorization);

    if (!found) {
      return authError(403, "bad_jwt", "invalid JWT");
    }

    const session = sessions.get(found.sessionId);

    if (!session) {
      return authError(403, "session_not_found", "Session not found");
    }

    const isLocal = url.searchParams.get("scope") === "local";

    for (const other of sessions.values()) {
      if (
        other.id === session.id ||
        (!isLocal && other.userId === session.userId)
      ) {
        sessions.delete(other.id);
      }
    }

    return { status: 204 };
  }

  return {
    async handle(request, url) {
      if (request.headers.apikey !== PUBLISHABLE_KEY) {
        return authError(401, "no_authorization", "Invalid API key");
      }

      const path = url.pathname.slice(AUTH_BASE.length);

      if (request.method === "POST" && path === "/logout") {
        return logout(request, url);
      }

      if (request.method !== "POST" || path !== "/token") {
        return authError(404, "not_found", "Not found");
      }

      const data = await readBody(request, BODY_MAX_BYTES);
      const body = data && parseJson(data)?.value;

      switch (url.searchParams.get("grant_type")) {
        case "password":
          return signIn(body);
        case "refresh_token":
          return renew(body);
        default:
          return authError(400, "validation_failed", "Unsupported grant type");
      }
    },
    userOf(authorization) {
      const found = validToken(authorization);

      return found && accounts.get(found.sessionId);
    },
    expireAccessTokens() {
      access.clear();
    },
    revokeRefreshTokens() {
      refresh.clear();
      sessions.clear();
    },
    countSessions: () => sessions.size,
  };
}
