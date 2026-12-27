import { z } from "zod";

import { session } from "@/api/app-session";
import { queryClient } from "@/api/query-client";
import { queryPersister } from "@/api/query-persister";
import { queryKeys } from "@/api/query-keys";
import { REFRESH_TOKEN_KEY } from "@/api/session";
import { readDraft, saveDraft } from "@/lib/drafts";
import { files } from "@/test-support/fake-file-system";
import { mockFetch } from "@/test-support/fake-fetch";
import { items } from "@/test-support/fake-secure-store";

jest.mock("expo-file-system", () =>
  jest.requireActual("@/test-support/fake-file-system"),
);
jest.mock("expo-secure-store", () =>
  jest.requireActual("@/test-support/fake-secure-store"),
);

async function openWithData() {
  mockFetch(() => Promise.reject(new Error("offline")));
  items.set(REFRESH_TOKEN_KEY, "refresh-0");
  await session.restore();
  saveDraft("site", { a: 1 });
  queryClient.setQueryData(queryKeys.settings, {});
  files.set("file:///document/query-cache.json", "{}");
}

const draft = () => readDraft("site", z.object({ a: z.number() }));

test("an expired session keeps drafts and data", async () => {
  await openWithData();
  await session.endSession("expired");
  expect(draft()).toEqual({ a: 1 });
  expect(queryClient.getQueryData(queryKeys.settings)).toEqual({});
});

test("signing out offline clears everything", async () => {
  await session.signOut();
  await openWithData();
  await session.signOut();
  await queryPersister.removeClient();
  expect(items.size).toBe(0);
  expect(queryClient.getQueryData(queryKeys.settings)).toBeUndefined();
  expect([...files.keys()]).toEqual([]);
});
