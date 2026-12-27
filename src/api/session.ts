import type { Auth, AuthTokens } from "@/api/auth";
import type { EndedReason, TokenSource } from "@/api/client";
import { ApiError, errorCodeOf } from "@/api/errors";
import { ERROR_CODES, type ConfigResponse } from "@/contracts/admin-v1";
import type { JsonFile } from "@/lib/json-file";

export const REFRESH_TOKEN_KEY = "session.refreshToken";
/** How long before it expires an access token is replaced. */
export const REFRESH_MARGIN_MS = 60_000;

export type SessionStatus = "loading" | "signedOut" | "signedIn";

export interface SessionSnapshot {
  status: SessionStatus;
  endedReason?: EndedReason;
}

export type ClearCause = "signOut" | EndedReason;

export interface SecureStorage {
  getItemAsync(key: string): Promise<string | null>;
  setItemAsync(key: string, value: string): Promise<void>;
  deleteItemAsync(key: string): Promise<void>;
}

export interface SessionDependencies {
  auth: Auth;
  secureStore: SecureStorage;
  configFile: JsonFile<ConfigResponse>;
  fetchConfig: () => Promise<ConfigResponse>;
  /** `GET /me`: rejects with `FORBIDDEN` when the account cannot edit. */
  verifyAdmin: () => Promise<unknown>;
  /** Forgets what the cause requires, besides the tokens. */
  clearData: (cause: ClearCause) => Promise<void>;
  now?: () => number;
}

export interface Session extends TokenSource {
  subscribe(listener: () => void): () => void;
  getSnapshot(): SessionSnapshot;
  restore(): Promise<void>;
  signIn(email: string, password: string): Promise<void>;
  signOut(): Promise<void>;
}

const ignore = () => undefined;

export function createSession({
  auth,
  secureStore,
  configFile,
  fetchConfig,
  verifyAdmin,
  clearData,
  now = Date.now,
}: SessionDependencies): Session {
  let snapshot: SessionSnapshot = { status: "loading" };
  const listeners = new Set<() => void>();

  /** Changes on sign in and out, so that older work cannot bring a session back. */
  let generation = 0;
  let active = false;
  let access: { token: string; expiresAt: number } | null = null;
  let refreshing: Promise<string> | null = null;
  let restoring: Promise<void> | null = null;
  let storeQueue: Promise<unknown> = Promise.resolve();

  const signedOutError = () => new ApiError(ERROR_CODES.unauthenticated);

  function publish(next: SessionSnapshot) {
    snapshot = next;
    listeners.forEach((listener) => listener());
  }

  /** Writes and deletions of the secure store happen in the order asked. */
  function inOrder(task: () => Promise<void>): Promise<void> {
    const result = storeQueue.then(task);
    storeQueue = result.catch(ignore);
    return result;
  }

  const readToken = () =>
    secureStore.getItemAsync(REFRESH_TOKEN_KEY).catch(() => null);

  async function refreshConfig(): Promise<ConfigResponse> {
    const config = await fetchConfig();
    try {
      configFile.write(config);
    } catch {
      // It is asked for again the next time.
    }
    return config;
  }

  async function getConfig(): Promise<ConfigResponse> {
    return configFile.read() ?? (await refreshConfig());
  }

  async function adopt(tokens: AuthTokens, owner: number) {
    await inOrder(async () => {
      if (owner !== generation) return;
      await secureStore.setItemAsync(REFRESH_TOKEN_KEY, tokens.refreshToken);
    });
    if (owner !== generation) throw signedOutError();
    access = {
      token: tokens.accessToken,
      expiresAt: now() + tokens.expiresIn * 1000,
    };
    active = true;
  }

  /** Drops the session on the phone and, when possible, in Supabase. */
  async function close(cause: ClearCause | null) {
    generation += 1;
    active = false;
    refreshing = null;
    const held = access;
    access = null;

    try {
      let token = held && held.expiresAt > now() ? held.token : null;
      if (cause !== "expired") {
        const config = await getConfig();
        if (!token) {
          const stored = await readToken();
          if (stored) {
            const result = await auth.refresh(config, stored);
            if (!result.ended) token = result.tokens.accessToken;
          }
        }
        if (token) await auth.signOut(config, token);
      }
    } catch {
      // Signing out does not depend on the connection.
    }

    await inOrder(() => secureStore.deleteItemAsync(REFRESH_TOKEN_KEY)).catch(
      ignore,
    );
    if (cause) await clearData(cause).catch(ignore);
  }

  async function endSession(reason: EndedReason) {
    if (!active) return;
    await close(reason);
    publish({ status: "signedOut", endedReason: reason });
  }

  async function runRefresh(owner: number): Promise<string> {
    const stored = await readToken();
    if (owner !== generation) throw signedOutError();
    if (!stored) {
      await endSession("expired");
      throw signedOutError();
    }
    const config = await getConfig();
    const result = await auth.refresh(config, stored);
    if (owner !== generation) throw signedOutError();
    if (result.ended) {
      await endSession("expired");
      throw signedOutError();
    }
    await adopt(result.tokens, owner);
    return result.tokens.accessToken;
  }

  function sharedRefresh(): Promise<string> {
    if (refreshing) return refreshing;
    const pending = runRefresh(generation).finally(() => {
      if (refreshing === pending) refreshing = null;
    });
    refreshing = pending;
    return pending;
  }

  async function open() {
    const owner = generation;
    const stored = await readToken();
    if (owner !== generation) return;
    active = stored !== null;
    publish({ status: active ? "signedIn" : "signedOut" });

    // In the background: without connection the app opens with what it has.
    void refreshConfig()
      .catch(ignore)
      .then(() => (active ? sharedRefresh() : undefined))
      .catch(ignore);
  }

  return {
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    getSnapshot: () => snapshot,
    restore() {
      restoring ??= open();
      return restoring;
    },

    async getAccessToken() {
      if (!active) throw signedOutError();
      const current = access;
      if (current && now() < current.expiresAt - REFRESH_MARGIN_MS) {
        return current.token;
      }
      try {
        return await sharedRefresh();
      } catch (error) {
        // Refreshing ahead of time failed, but the token still works.
        if (active && current && now() < current.expiresAt) {
          return current.token;
        }
        throw error;
      }
    },

    async refresh(refusedToken) {
      if (!active) throw signedOutError();
      if (access && access.token !== refusedToken) return access.token;
      return sharedRefresh();
    },

    endSession,

    async signIn(email, password) {
      generation += 1;
      const owner = generation;
      refreshing = null;
      const config = await getConfig();
      const tokens = await auth.signIn(config, email, password);
      await adopt(tokens, owner);
      try {
        await verifyAdmin();
      } catch (error) {
        if (errorCodeOf(error) === ERROR_CODES.forbidden) {
          await endSession("forbidden");
        } else if (owner === generation) {
          await close(null);
          publish({ status: "signedOut" });
        }
        throw error;
      }
      if (owner === generation) publish({ status: "signedIn" });
    },

    async signOut() {
      await close("signOut");
      publish({ status: "signedOut" });
    },
  };
}
