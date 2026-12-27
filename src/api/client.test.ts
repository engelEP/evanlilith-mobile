import { z } from "zod";

import { request, setTokenSource, type TokenSource } from "@/api/client";
import { ApiError } from "@/api/errors";
import { failure, json, mockFetch, never } from "@/test-support/fake-fetch";

const schema = z.object({ ok: z.boolean() });

const tokens = {
  getAccessToken: jest.fn(async () => "old"),
  refresh: jest.fn(async () => "new"),
  endSession: jest.fn(async () => undefined),
} satisfies TokenSource;

const get = (extra: { signal?: AbortSignal; timeoutMs?: number } = {}) =>
  request(schema, { path: "/thing", ...extra });

async function errorOf(promise: Promise<unknown>): Promise<ApiError> {
  const error: unknown = await promise.then(
    () => undefined,
    (reason: unknown) => reason,
  );
  if (!(error instanceof ApiError)) throw new Error("Expected an ApiError");
  return error;
}

beforeEach(() => setTokenSource(tokens));
afterEach(() => jest.useRealTimers());

test("sends address, token, query and body", async () => {
  const calls = mockFetch(() => json({ ok: true }));
  await request(schema, {
    method: "POST",
    path: "/thing",
    query: { status: "DRAFT", other: undefined },
    body: { a: 1 },
  });
  expect(calls[0]).toMatchObject({
    url: "https://api.test/api/admin/v1/thing?status=DRAFT",
    method: "POST",
    body: { a: 1 },
    headers: {
      authorization: "Bearer old",
      "content-type": "application/json",
    },
  });
});

test("times out", async () => {
  jest.useFakeTimers();
  mockFetch(never);
  const result = errorOf(get());
  await jest.advanceTimersByTimeAsync(15_000);
  expect((await result).code).toBe("TIMEOUT");
});

test("passes on the abort of the caller", async () => {
  mockFetch(never);
  const controller = new AbortController();
  const result = get({ signal: controller.signal });
  setTimeout(() => controller.abort(), 0);
  await expect(result).rejects.toMatchObject({ name: "AbortError" });
});

test("reports a network failure", async () => {
  mockFetch(() => Promise.reject(new Error("https://secret.test")));
  const error = await errorOf(get());
  expect(error.code).toBe("NETWORK");
  expect(error.message).toBe("NETWORK");
});

test.each([
  ["an HTML page", new Response("<!doctype html>", { status: 200 })],
  ["an HTML error page", new Response("<html>", { status: 502 })],
  ["an answer that does not fit", json({ ok: "yes" })],
])("refuses %s", async (_name, response) => {
  mockFetch(() => response);
  expect((await errorOf(get())).code).toBe("INVALID_RESPONSE");
});

test("keeps the code and fields of an error, not its message", async () => {
  mockFetch(() =>
    failure(409, "NOT_PUBLISHABLE", { "name.en": "REQUIRED", x: "NEW_CODE" }),
  );
  const error = await errorOf(get());
  expect(error).toMatchObject({
    code: "NOT_PUBLISHABLE",
    status: 409,
    fields: { "name.en": "REQUIRED", x: "INVALID" },
  });
  expect(JSON.stringify(error)).not.toContain("Server words");
});

test("falls back to UNEXPECTED for an unknown code", async () => {
  mockFetch(() => failure(418, "TEAPOT"));
  expect((await errorOf(get())).code).toBe("UNEXPECTED");
});

test("refreshes once after a 401 and repeats", async () => {
  const calls = mockFetch(({ headers }) =>
    headers.authorization === "Bearer new"
      ? json({ ok: true })
      : failure(401, "UNAUTHENTICATED"),
  );
  await expect(get()).resolves.toEqual({ ok: true });
  expect(tokens.refresh).toHaveBeenCalledWith("old");
  expect(calls).toHaveLength(2);
});

test("ends the session after a second 401", async () => {
  const calls = mockFetch(() => failure(401, "UNAUTHENTICATED"));
  expect((await errorOf(get())).code).toBe("UNAUTHENTICATED");
  expect(calls).toHaveLength(2);
  expect(tokens.endSession).toHaveBeenCalledWith("expired");
});

test("ends the session on a 403", async () => {
  mockFetch(() => failure(403, "FORBIDDEN"));
  await errorOf(get());
  expect(tokens.endSession).toHaveBeenCalledWith("forbidden");
});
