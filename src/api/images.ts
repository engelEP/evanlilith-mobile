import {
  useInfiniteQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";

import { request } from "@/api/client";
import { reloadIfStale } from "@/api/mutation-errors";
import { paging, reloadPages, type Pages } from "@/api/pages";
import { patchListed } from "@/api/products";
import { queryKeys } from "@/api/query-keys";
import {
  imagePageResponse,
  imageResponse,
  uploadResponse,
  type ImageCreate,
  type ImagePageResponse,
  type ImageResponse,
  type ImageUpdate,
  type UploadCreate,
  type UploadResponse,
} from "@/contracts/admin-v1";

/** The server draws the photo again, which takes longer than other requests. */
export const IMAGE_CREATE_TIMEOUT_MS = 60_000;

/** Uploaded photos, page by page, newest first. */
export function useImagePages() {
  return useInfiniteQuery({
    ...paging,
    queryKey: queryKeys.images,
    queryFn: ({ pageParam, signal }) =>
      request(imagePageResponse, {
        path: "/images",
        query: { cursor: pageParam },
        signal,
      }),
    select: (data) => data.pages.flatMap((page) => page.images),
  });
}

/** Asks for the newest photos again, if they were ever shown. */
export function useReloadImages(): () => Promise<void> {
  const client = useQueryClient();
  return () => reloadPages(client, queryKeys.images);
}

/** A one-time address for the file of a photo. */
export function createUpload(
  signal?: AbortSignal,
  contentType: UploadCreate["contentType"] = "image/jpeg",
): Promise<UploadResponse> {
  return request(uploadResponse, {
    method: "POST",
    path: "/uploads",
    body: { contentType },
    signal,
  });
}

export function createImage(
  input: ImageCreate,
  signal?: AbortSignal,
): Promise<ImageResponse> {
  return request(imageResponse, {
    method: "POST",
    path: "/images",
    body: input,
    timeoutMs: IMAGE_CREATE_TIMEOUT_MS,
    signal,
  });
}

export function useUpdateImage() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ id, alt }: { id: string } & ImageUpdate) =>
      request(imageResponse, {
        method: "PATCH",
        path: `/images/${encodeURIComponent(id)}`,
        body: { alt },
      }),
    onSuccess: (image) => {
      const renew = (item: ImageResponse) =>
        item.id === image.id ? image : item;
      client.setQueryData<Pages<ImagePageResponse>>(
        queryKeys.images,
        (data) =>
          data && {
            ...data,
            pages: data.pages.map((page) => ({
              ...page,
              images: page.images.map(renew),
            })),
          },
      );
      client.setQueryData<ImageResponse[]>(queryKeys.gallery, (list) =>
        list?.map(renew),
      );
      patchListed(client, (product) => ({
        ...product,
        image: product.image && renew(product.image),
      }));
      // The photo and its text are also shown in all of these.
      for (const queryKey of [
        queryKeys.gallery,
        queryKeys.categories,
        queryKeys.products.featured,
      ]) {
        void client.invalidateQueries({ queryKey });
      }
    },
    onError: (error) => reloadIfStale(client, queryKeys.gallery, error),
  });
}
