import {
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query";
import { z } from "zod";

import { request } from "@/api/client";
import { reloadIfStale } from "@/api/mutation-errors";
import { queryKeys } from "@/api/query-keys";
import {
  categoryListResponse,
  categoryResponse,
  type CategoryCreate,
  type CategoryResponse,
  type CategoryUpdate,
} from "@/contracts/admin-v1";

const emptyResponse = z.object({});

export function useCategories() {
  return useQuery({
    queryKey: queryKeys.categories,
    queryFn: async ({ signal }) => {
      const answer = await request(categoryListResponse, {
        path: "/categories",
        signal,
      });
      return answer.categories;
    },
  });
}

function change(
  client: QueryClient,
  update: (list: CategoryResponse[]) => CategoryResponse[],
) {
  client.setQueryData<CategoryResponse[]>(queryKeys.categories, (list) =>
    list ? update(list) : list,
  );
  void client.invalidateQueries({ queryKey: queryKeys.categories });
}

export function useCreateCategory() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: CategoryCreate) =>
      request(categoryResponse, {
        method: "POST",
        path: "/categories",
        body: input,
      }),
    onSuccess: (category) => change(client, (list) => [...list, category]),
    onError: (error) => reloadIfStale(client, queryKeys.categories, error),
  });
}

export function useUpdateCategory() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ id, changes }: { id: string; changes: CategoryUpdate }) =>
      request(categoryResponse, {
        method: "PATCH",
        path: `/categories/${encodeURIComponent(id)}`,
        body: changes,
      }),
    onSuccess: (category) =>
      change(client, (list) =>
        list.map((item) => (item.id === category.id ? category : item)),
      ),
    onError: (error) => reloadIfStale(client, queryKeys.categories, error),
  });
}

export function useDeleteCategory() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      request(emptyResponse, {
        method: "DELETE",
        path: `/categories/${encodeURIComponent(id)}`,
      }),
    onSuccess: (_answer, id) =>
      change(client, (list) => list.filter((item) => item.id !== id)),
    onError: (error) => reloadIfStale(client, queryKeys.categories, error),
  });
}

/** Takes the ids of every collection, in the wanted order. */
export function useOrderCategories() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (ids: string[]) =>
      request(categoryListResponse, {
        method: "PUT",
        path: "/categories/order",
        body: { ids },
      }),
    onSuccess: ({ categories }) => change(client, () => categories),
    onError: (error) => reloadIfStale(client, queryKeys.categories, error),
  });
}
