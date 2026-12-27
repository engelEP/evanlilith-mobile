import { z } from "zod";

import { ApiError, CLIENT_ERROR_CODES } from "@/api/errors";
import { send, type Answer } from "@/api/http";
import { ERROR_CODES, type ConfigResponse } from "@/contracts/admin-v1";

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  /** Seconds. */
  expiresIn: number;
}

export type RefreshResult =
  { ended: false; tokens: AuthTokens } | { ended: true };

export interface Auth {
  signIn(
    config: ConfigResponse,
    email: string,
    password: string,
  ): Promise<AuthTokens>;
  refresh(config: ConfigResponse, refreshToken: string): Promise<RefreshResult>;
  signOut(config: ConfigResponse, accessToken: string): Promise<void>;
}

const tokenBody = z.object({
  access_token: z.string().min(1),
  refresh_token: z.string().min(1),
  expires_in: z.number().positive(),
});

const failureBody = z.object({ error_code: z.string() });

/** The server will not accept this refresh token again. */
const ENDED_CODES: readonly string[] = [
  "refresh_token_not_found",
  "refresh_token_already_used",
  "session_expired",
  "session_not_found",
  "user_not_found",
  "user_banned",
];
const INVALID_CREDENTIALS = "invalid_credentials";
const RATE_LIMIT_CODE = "over_request_rate_limit";

function post(
  config: ConfigResponse,
  path: string,
  { body, token }: { body?: unknown; token?: string },
): Promise<Answer> {
  const headers: Record<string, string> = {
    apikey: config.supabasePublishableKey,
  };
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (token) headers.Authorization = `Bearer ${token}`;
  return send(`${config.supabaseUrl.replace(/\/+$/, "")}/auth/v1/${path}`, {
    method: "POST",
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

function errorCodeIn({ json }: Answer): string | undefined {
  return failureBody.safeParse(json).data?.error_code;
}

function failure(answer: Answer): ApiError {
  const { status } = answer;
  const code = errorCodeIn(answer);
  if (status === 429 || code === RATE_LIMIT_CODE) {
    return new ApiError(CLIENT_ERROR_CODES.rateLimited, { status });
  }
  if (code === INVALID_CREDENTIALS) {
    return new ApiError(CLIENT_ERROR_CODES.invalidCredentials, { status });
  }
  if (status >= 500) {
    return new ApiError(ERROR_CODES.authUnavailable, { status });
  }
  return new ApiError(ERROR_CODES.unexpected, { status });
}

function tokensIn({ status, json }: Answer): AuthTokens {
  const result = tokenBody.safeParse(json);
  if (!result.success) {
    throw new ApiError(CLIENT_ERROR_CODES.invalidResponse, { status });
  }
  return {
    accessToken: result.data.access_token,
    refreshToken: result.data.refresh_token,
    expiresIn: result.data.expires_in,
  };
}

/** Supabase Auth over HTTP, without its SDK. */
export const supabaseAuth: Auth = {
  async signIn(config, email, password) {
    const answer = await post(config, "token?grant_type=password", {
      body: { email, password },
    });
    if (!answer.ok) throw failure(answer);
    return tokensIn(answer);
  },

  async refresh(config, refreshToken) {
    const answer = await post(config, "token?grant_type=refresh_token", {
      body: { refresh_token: refreshToken },
    });
    if (answer.ok) return { ended: false, tokens: tokensIn(answer) };
    const code = errorCodeIn(answer);
    if (answer.status < 500 && code && ENDED_CODES.includes(code)) {
      return { ended: true };
    }
    throw failure(answer);
  },

  async signOut(config, accessToken) {
    const answer = await post(config, "logout?scope=local", {
      token: accessToken,
    });
    if (!answer.ok) throw failure(answer);
  },
};
