import { supabaseAuth } from "@/api/auth";
import { ApiError } from "@/api/errors";
import { createSession, REFRESH_TOKEN_KEY } from "@/api/session";
import { configResponse, type ConfigResponse } from "@/contracts/admin-v1";
import { jsonFile } from "@/lib/json-file";
import { json, mockFetch } from "@/test-support/fake-fetch";
import { files } from "@/test-support/fake-file-system";
import * as secureStore from "@/test-support/fake-secure-store";
import { config } from "@/test-support/fixtures";

jest.mock("expo-file-system", () =>
  jest.requireActual("@/test-support/fake-file-system"),
);

const grant = (n: number) => ({
  access_token: `access-${n}`,
  refresh_token: `refresh-${n}`,
  expires_in: 3600,
});

const offline = () => Promise.reject(new Error("offline"));
const refused = (code: string) => json({ error_code: code }, 400);
const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

let clock: number;

function setup({
  token = "refresh-0" as string | null,
  verifyAdmin = jest.fn(async (): Promise<unknown> => undefined),
  fetchConfig = jest.fn(async (): Promise<ConfigResponse> => config),
} = {}) {
  if (token) secureStore.items.set(REFRESH_TOKEN_KEY, token);
  const clearData = jest.fn(async () => undefined);
  const session = createSession({
    auth: supabaseAuth,
    secureStore,
    configFile: jsonFile(configResponse, "config.json"),
    fetchConfig,
    verifyAdmin,
    clearData,
    now: () => clock,
  });
  return { session, clearData, verifyAdmin };
}

beforeEach(() => {
  clock = 0;
  files.clear();
  secureStore.items.clear();
});

const stored = () => secureStore.items.get(REFRESH_TOKEN_KEY);

test("opens signed out without a token", async () => {
  mockFetch(() => json(grant(1)));
  const { session } = setup({ token: null });
  await session.restore();
  expect(session.getSnapshot()).toEqual({ status: "signedOut" });
});

test("treats an unreadable secure store as signed out", async () => {
  secureStore.getItemAsync.mockRejectedValueOnce(new Error("keystore"));
  const { session } = setup();
  await session.restore();
  expect(session.getSnapshot().status).toBe("signedOut");
});

test("sends one refresh for several requests, without a session token", async () => {
  const calls = mockFetch(() => json(grant(1)));
  const { session } = setup();
  await session.restore();
  const tokens = await Promise.all([
    session.getAccessToken(),
    session.getAccessToken(),
  ]);
  await settle();
  expect(tokens).toEqual(["access-1", "access-1"]);
  expect(calls).toHaveLength(1);
  expect(calls[0]?.url).toContain("grant_type=refresh_token");
  expect(calls[0]?.headers).not.toHaveProperty("authorization");
  expect(calls[0]?.headers.apikey).toBe(config.supabasePublishableKey);
  expect(stored()).toBe("refresh-1");
});

test("refreshes slightly before expiry", async () => {
  let n = 0;
  mockFetch(() => json(grant(++n)));
  const { session } = setup();
  await session.restore();
  await expect(session.getAccessToken()).resolves.toBe("access-1");
  clock = 3_500_000;
  await expect(session.getAccessToken()).resolves.toBe("access-1");
  clock = 3_550_000;
  await expect(session.getAccessToken()).resolves.toBe("access-2");
});

test("opens without connection and keeps the session", async () => {
  mockFetch(offline);
  const { session } = setup({ fetchConfig: jest.fn(offline) });
  jsonFile(configResponse, "config.json").write(config);
  await session.restore();
  await expect(session.getAccessToken()).rejects.toMatchObject({
    code: "NETWORK",
  });
  expect(session.getSnapshot()).toEqual({ status: "signedIn" });
  expect(stored()).toBe("refresh-0");
});

test("a server error while refreshing is not a sign out", async () => {
  mockFetch(() => json({}, 500));
  const { session } = setup();
  await session.restore();
  await expect(session.getAccessToken()).rejects.toMatchObject({
    code: "AUTH_UNAVAILABLE",
  });
  expect(session.getSnapshot().status).toBe("signedIn");
});

test("a refused refresh ends the session and keeps drafts", async () => {
  mockFetch(() => refused("refresh_token_already_used"));
  const { session, clearData } = setup();
  await session.restore();
  await settle();
  expect(session.getSnapshot()).toEqual({
    status: "signedOut",
    endedReason: "expired",
  });
  expect(stored()).toBeUndefined();
  expect(clearData).toHaveBeenCalledWith("expired");
  expect(clearData).not.toHaveBeenCalledWith("signOut");
});

test("sign out during a refresh does not bring the session back", async () => {
  let answer: (response: Response) => void = () => undefined;
  mockFetch(({ url }) =>
    url.includes("logout")
      ? json({})
      : new Promise<Response>((resolve) => {
          answer = resolve;
        }),
  );
  const { session } = setup();
  await session.restore();
  const waiting = session.getAccessToken().catch((error: unknown) => error);
  await settle();
  const first = answer;
  const leaving = session.signOut();
  await settle();
  // The refresh made only to tell Supabase.
  answer(json(grant(9)));
  await leaving;
  first(json(grant(1)));
  expect(await waiting).toBeInstanceOf(ApiError);
  expect(stored()).toBeUndefined();
  expect(session.getSnapshot()).toEqual({ status: "signedOut" });
  await expect(session.getAccessToken()).rejects.toBeInstanceOf(ApiError);
});

test("signs in an administrator", async () => {
  mockFetch(() => json(grant(1)));
  const { session, verifyAdmin } = setup({ token: null });
  await session.signIn("a@example.test", "test-password");
  expect(verifyAdmin).toHaveBeenCalled();
  expect(session.getSnapshot()).toEqual({ status: "signedIn" });
  expect(stored()).toBe("refresh-1");
  expect([...files.values()].join()).not.toContain("test-password");
});

test("reports wrong credentials", async () => {
  mockFetch(() => refused("invalid_credentials"));
  const { session } = setup({ token: null });
  await expect(session.signIn("a@example.test", "x")).rejects.toMatchObject({
    code: "INVALID_CREDENTIALS",
  });
});

test("signs out an account that is not the administrator", async () => {
  const calls = mockFetch(({ url }) =>
    url.includes("logout") ? json({}) : json(grant(1)),
  );
  const { session, clearData } = setup({
    token: null,
    verifyAdmin: jest.fn(async () => {
      throw new ApiError("FORBIDDEN", { status: 403 });
    }),
  });
  await expect(session.signIn("a@example.test", "x")).rejects.toMatchObject({
    code: "FORBIDDEN",
  });
  expect(session.getSnapshot()).toEqual({
    status: "signedOut",
    endedReason: "forbidden",
  });
  expect(stored()).toBeUndefined();
  expect(clearData).toHaveBeenCalledWith("forbidden");
  expect(calls.at(-1)?.headers.authorization).toBe("Bearer access-1");
});

test("does not keep a session that could not be verified", async () => {
  mockFetch(() => json(grant(1)));
  const { session } = setup({
    token: null,
    verifyAdmin: jest.fn(async () => {
      throw new ApiError("NETWORK");
    }),
  });
  await expect(session.signIn("a@example.test", "x")).rejects.toMatchObject({
    code: "NETWORK",
  });
  expect(session.getSnapshot()).toEqual({ status: "signedOut" });
  expect(stored()).toBeUndefined();
});

test("signs out without connection", async () => {
  mockFetch(offline);
  const { session, clearData } = setup();
  await session.restore();
  await session.signOut();
  expect(stored()).toBeUndefined();
  expect(clearData).toHaveBeenCalledWith("signOut");
  expect(session.getSnapshot()).toEqual({ status: "signedOut" });
});
