import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { request } from "@/api/client";
import { reloadIfStale } from "@/api/mutation-errors";
import { queryKeys } from "@/api/query-keys";
import { imageListResponse } from "@/contracts/admin-v1";

export function useGallery() {
  return useQuery({
    queryKey: queryKeys.gallery,
    queryFn: async ({ signal }) => {
      const answer = await request(imageListResponse, {
        path: "/gallery",
        signal,
      });
      return answer.images;
    },
  });
}

/** Takes the whole gallery, in order. */
export function useSaveGallery() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (imageIds: string[]) =>
      request(imageListResponse, {
        method: "PUT",
        path: "/gallery",
        body: { imageIds },
      }),
    onSuccess: ({ images }) => {
      client.setQueryData(queryKeys.gallery, images);
      void client.invalidateQueries({ queryKey: queryKeys.gallery });
    },
    onError: (error) => reloadIfStale(client, queryKeys.gallery, error),
  });
}
