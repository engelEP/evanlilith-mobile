import {
  dehydrate,
  onlineManager,
  QueryClientProvider,
} from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react-native";
import type { ReactNode } from "react";
import { z } from "zod";

import { setTokenSource } from "@/api/client";
import {
  useCreateProduct,
  useProduct,
  useProductPages,
  useUpdateProduct,
} from "@/api/products";
import { createQueryClient } from "@/api/query-client";
import { createFilePersister, PERSIST_DELAY_MS } from "@/api/query-persister";
import { queryKeys } from "@/api/query-keys";
import type { ProductResponse } from "@/contracts/admin-v1";
import { failure, json, mockFetch } from "@/test-support/fake-fetch";
import { files } from "@/test-support/fake-file-system";
import { testProduct } from "@/test-support/fixtures";

jest.mock("expo-file-system", () =>
  jest.requireActual("@/test-support/fake-file-system"),
);

const ID = "11111111-1111-4111-8111-111111111111";
const OTHER_ID = "55555555-5555-4555-8555-555555555555";

function setup() {
  setTokenSource({
    getAccessToken: async () => "token",
    refresh: async () => "token",
    endSession: async () => undefined,
  });
  const client = createQueryClient();
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return { client, wrapper };
}

afterEach(() => jest.useRealTimers());

const page = (
  products: ProductResponse[],
  nextCursor: string | null = null,
) => ({ products, nextCursor });
const pagesOf = (...pages: ReturnType<typeof page>[]) => ({
  pages,
  pageParams: pages.map((_, index) => (index === 0 ? undefined : OTHER_ID)),
});

test("a product starts from a page that shows it", async () => {
  mockFetch(() => json(testProduct(ID)));
  const { client, wrapper } = setup();
  client.setQueryData(
    queryKeys.products.page({}),
    pagesOf(page([], OTHER_ID), page([testProduct(ID)])),
  );
  const { result } = await renderHook(() => useProduct(ID), { wrapper });
  expect(result.current.data?.id).toBe(ID);
});

test("asks the server to search and filter, page by page", async () => {
  const calls = mockFetch(({ url }) =>
    json(
      url.includes("cursor=")
        ? page([testProduct(ID)])
        : page([testProduct(OTHER_ID)], OTHER_ID),
    ),
  );
  const { wrapper } = setup();
  const { result } = await renderHook(
    () => useProductPages({ status: "DRAFT", search: "uña lila" }),
    { wrapper },
  );
  await waitFor(() => expect(result.current.hasNextPage).toBe(true));
  await act(() => result.current.fetchNextPage());
  await waitFor(() => expect(result.current.data).toHaveLength(2));

  expect(result.current.hasNextPage).toBe(false);
  expect(calls.map(({ url }) => url.split("?")[1])).toEqual([
    "status=DRAFT&search=u%C3%B1a%20lila",
    `status=DRAFT&search=u%C3%B1a%20lila&cursor=${OTHER_ID}`,
  ]);
});

test("an edit changes the pages without asking for them again", async () => {
  const saved = testProduct(ID, { name: { es: "Otro", en: "" } });
  const calls = mockFetch(({ method }) =>
    method === "PATCH" ? json(saved) : json(page([])),
  );
  const { client, wrapper } = setup();
  const key = queryKeys.products.page({});
  client.setQueryData(
    key,
    pagesOf(page([testProduct(OTHER_ID)], OTHER_ID), page([testProduct(ID)])),
  );
  const { result } = await renderHook(() => useUpdateProduct(), { wrapper });
  await act(() =>
    result.current.mutateAsync({ id: ID, changes: { name: { es: "Otro" } } }),
  );

  expect(client.getQueryData(key)).toMatchObject({
    pages: [{}, { products: [saved] }],
  });
  expect(client.getQueryData(queryKeys.products.detail(ID))).toEqual(saved);
  expect(calls.map(({ method }) => method)).toEqual(["PATCH"]);
});

test("a new one asks for the first page only", async () => {
  const calls = mockFetch(({ method }) =>
    method === "POST" ? json(testProduct(ID), 201) : json(page([])),
  );
  const { client, wrapper } = setup();
  client.setQueryData(
    queryKeys.products.page({}),
    pagesOf(page([], OTHER_ID), page([], OTHER_ID), page([])),
  );
  const { result } = await renderHook(
    () => ({ list: useProductPages({}), create: useCreateProduct() }),
    { wrapper },
  );
  await act(() =>
    result.current.create.mutateAsync({
      name: { es: "Prueba" },
      categoryId: OTHER_ID,
    }),
  );
  await waitFor(() => expect(result.current.list.isFetching).toBe(false));
  expect(
    calls
      .filter(({ url }) => /\/products(\?|$)/.test(url))
      .map((c) => c.method),
  ).toEqual(["POST", "GET"]);
});

test("a conflict loads the list again", async () => {
  const calls = mockFetch(({ method }) =>
    method === "GET" ? json(page([])) : failure(409, "CONFLICT"),
  );
  const { wrapper } = setup();
  const { result } = await renderHook(
    () => ({ list: useProductPages({}), update: useUpdateProduct() }),
    { wrapper },
  );
  await waitFor(() => expect(result.current.list.isSuccess).toBe(true));
  await act(async () => {
    result.current.update.mutate({ id: ID, changes: { featured: true } });
  });
  await waitFor(() =>
    expect(calls.filter((call) => call.method === "GET")).toHaveLength(2),
  );
});

test("a save offline fails at once and is not repeated", async () => {
  const calls = mockFetch(() => Promise.reject(new Error("offline")));
  const { wrapper } = setup();
  onlineManager.setOnline(false);
  const { result } = await renderHook(() => useUpdateProduct(), { wrapper });
  await act(async () => {
    result.current.mutate({ id: ID, changes: { featured: true } });
  });
  await waitFor(() => expect(result.current.isError).toBe(true));
  expect(result.current.error).toMatchObject({ code: "NETWORK" });
  expect(result.current.isPaused).toBe(false);
  expect(calls).toHaveLength(1);
  onlineManager.setOnline(true);
});

test("saves data without errors and reads it back", () => {
  jest.useFakeTimers();
  files.clear();
  const persister = createFilePersister();
  void persister.persistClient({
    timestamp: 1,
    buster: "1",
    clientState: {
      mutations: [],
      queries: [
        {
          dehydratedAt: 1,
          queryHash: "h",
          queryKey: ["settings"],
          state: {
            data: 1,
            dataUpdateCount: 1,
            dataUpdatedAt: 1,
            error: new Error("offline"),
            errorUpdateCount: 1,
            errorUpdatedAt: 1,
            fetchFailureCount: 1,
            fetchFailureReason: null,
            fetchMeta: null,
            isInvalidated: false,
            status: "error",
            fetchStatus: "idle",
          },
        },
      ],
    },
  });
  jest.advanceTimersByTime(PERSIST_DELAY_MS);
  expect(createFilePersister().restoreClient()).toMatchObject({
    clientState: {
      queries: [{ state: { data: 1, status: "success", error: null } }],
    },
  });
});

test("saves only the first page of a list", () => {
  jest.useFakeTimers();
  files.clear();
  const { client } = setup();
  client.setQueryData(
    queryKeys.products.page({}),
    pagesOf(page([testProduct(ID)], OTHER_ID), page([])),
  );
  void createFilePersister().persistClient({
    timestamp: 1,
    buster: "1",
    clientState: dehydrate(client),
  });
  jest.advanceTimersByTime(PERSIST_DELAY_MS);
  const [saved] = z
    .object({
      clientState: z.object({
        queries: z.array(
          z.object({
            state: z.object({
              data: z.object({ pages: z.array(z.unknown()) }),
            }),
          }),
        ),
      }),
    })
    .parse(createFilePersister().restoreClient()).clientState.queries;
  expect(saved?.state.data.pages).toHaveLength(1);
});
