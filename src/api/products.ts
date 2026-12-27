import {
  keepPreviousData,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query";

import { request } from "@/api/client";
import { isStale } from "@/api/mutation-errors";
import { paging, reloadPages, type Pages } from "@/api/pages";
import { queryKeys, type ProductQuery } from "@/api/query-keys";
import { NEW_ITEM } from "@/constants/routes";
import {
  productListResponse,
  productPageResponse,
  productResponse,
  type ProductCreate,
  type ProductPageResponse,
  type ProductResponse,
  type ProductUpdate,
} from "@/contracts/admin-v1";

const SEARCH_GC_MS = 60_000;

/** Page by page, newest first. The server searches and filters. */
export function useProductPages({ status, search }: ProductQuery) {
  return useInfiniteQuery({
    ...paging,
    queryKey: queryKeys.products.page({ status, search }),
    queryFn: ({ pageParam, signal }) =>
      request(productPageResponse, {
        path: "/products",
        query: { status, search: search || undefined, cursor: pageParam },
        signal,
      }),
    select: (data) => data.pages.flatMap((page) => page.products),
    placeholderData: keepPreviousData,
    // Searches come and go: they are not worth keeping.
    ...(search && { gcTime: SEARCH_GC_MS, meta: { persist: false } }),
  });
}

/** At most `FEATURED_MAX`, in the order of the home page. */
export function useFeaturedProducts({ enabled = true } = {}) {
  return useQuery({
    queryKey: queryKeys.products.featured,
    queryFn: async ({ signal }) => {
      const answer = await request(productListResponse, {
        path: "/products/featured",
        signal,
      });
      return answer.products;
    },
    enabled,
  });
}

/** The product as some list already shows it. */
function findListed(client: QueryClient, id: string) {
  const pages = client
    .getQueriesData<Pages<ProductPageResponse>>({
      queryKey: queryKeys.products.pages,
    })
    .flatMap(([, data]) => data?.pages ?? [])
    .flatMap((page) => page.products);
  const featured =
    client.getQueryData<ProductResponse[]>(queryKeys.products.featured) ?? [];
  return [...pages, ...featured].find((product) => product.id === id);
}

export function useProduct(id: string) {
  const client = useQueryClient();
  return useQuery({
    queryKey: queryKeys.products.detail(id),
    queryFn: ({ signal }) =>
      request(productResponse, {
        path: `/products/${encodeURIComponent(id)}`,
        signal,
      }),
    enabled: id !== NEW_ITEM && id !== "",
    initialData: () => findListed(client, id),
    // Shown at once, and asked for again.
    initialDataUpdatedAt: 0,
  });
}

/** Changes a product wherever a page shows it, without asking for the pages. */
export function patchListed(
  client: QueryClient,
  change: (product: ProductResponse) => ProductResponse,
) {
  client.setQueriesData<Pages<ProductPageResponse>>(
    { queryKey: queryKeys.products.pages },
    (data) =>
      data && {
        ...data,
        pages: data.pages.map((page) => ({
          ...page,
          products: page.products.map(change),
        })),
      },
  );
}

/** What depends on a product besides its own row. */
function refreshAround(client: QueryClient) {
  void client.invalidateQueries({ queryKey: queryKeys.products.featured });
  // Each collection says how many products it has.
  void client.invalidateQueries({ queryKey: queryKeys.categories });
}

function reloadIfStale(client: QueryClient, error: unknown) {
  if (!isStale(error)) return;
  void reloadPages(client, queryKeys.products.pages);
  refreshAround(client);
}

/** The same `id` sent again does not create another one. */
export function useCreateProduct() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: ProductCreate) =>
      request(productResponse, {
        method: "POST",
        path: "/products",
        body: input,
      }),
    onSuccess: (product) => {
      client.setQueryData(queryKeys.products.detail(product.id), product);
      void reloadPages(client, queryKeys.products.pages);
      refreshAround(client);
    },
    onError: (error) => reloadIfStale(client, error),
  });
}

export function useUpdateProduct() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ id, changes }: { id: string; changes: ProductUpdate }) =>
      request(productResponse, {
        method: "PATCH",
        path: `/products/${encodeURIComponent(id)}`,
        body: changes,
      }),
    onSuccess: (product, { changes }) => {
      client.setQueryData(queryKeys.products.detail(product.id), product);
      patchListed(client, (item) => (item.id === product.id ? product : item));
      // It may belong to other lists now.
      if (changes.status) void reloadPages(client, queryKeys.products.pages);
      refreshAround(client);
    },
    onError: (error) => reloadIfStale(client, error),
  });
}

/** Takes the ids of every featured product, in the wanted order. */
export function useOrderProducts() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (ids: string[]) =>
      request(productListResponse, {
        method: "PUT",
        path: "/products/order",
        body: { ids },
      }),
    onSuccess: ({ products }) => {
      client.setQueryData(queryKeys.products.featured, products);
    },
    onError: (error) => reloadIfStale(client, error),
  });
}
