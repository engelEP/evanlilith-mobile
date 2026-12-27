import { ERROR_CODES, FIELD_CODES } from "../../src/contracts/admin-v1.ts";
import type {
  CategoryResponse,
  ImageResponse,
  ProductResponse,
  SettingsResponse,
} from "../../src/contracts/admin-v1.ts";

import { ApiError } from "./api-error.ts";

export const BUCKET = "site-images";
export const PUBLIC_PHOTOS = `/storage/v1/object/public/${BUCKET}/`;

export interface Photo {
  id: string;
  /** Key in `files`. The address is built from the host of each request. */
  path: string;
  width: number;
  height: number;
  alt: { es: string; en: string };
  createdAt: number;
}

export type Product = Omit<ProductResponse, "image"> & {
  imageId: string | null;
  position: number;
  createdAt: number;
};

export type Category = Omit<CategoryResponse, "images" | "productCount"> & {
  imageIds: string[];
  position: number;
};

export interface StoredFile {
  contentType: string;
  data: Buffer;
}

/** A one-time address. */
export interface Upload {
  token: string;
  used: boolean;
}

export interface State {
  photos: Photo[];
  products: Product[];
  categories: Category[];
  gallery: string[];
  settings: SettingsResponse;
  files: Map<string, StoredFile>;
  uploads: Map<string, Upload>;
}

/** By position, and then by slug, as the database query does. */
export function inOrder<Row extends { position: number; slug: string }>(
  rows: readonly Row[],
): Row[] {
  return [...rows].sort(
    (a, b) => a.position - b.position || a.slug.localeCompare(b.slug),
  );
}

/** One page, newest first, and where the next one starts. */
export function pageOf<Row extends { id: string; createdAt: number }>(
  rows: readonly Row[],
  { cursor, limit }: { cursor?: string | undefined; limit: number },
): { rows: Row[]; nextCursor: string | null } {
  const sorted = [...rows].sort(
    (a, b) => b.createdAt - a.createdAt || b.id.localeCompare(a.id),
  );
  const start = cursor ? sorted.findIndex(({ id }) => id === cursor) + 1 : 0;
  const page = cursor && start === 0 ? [] : sorted.slice(start, start + limit);
  const isLast = start + limit >= sorted.length;

  return { rows: page, nextCursor: isLast ? null : (page.at(-1)?.id ?? null) };
}

export function nextPosition(rows: readonly { position: number }[]): number {
  return Math.max(-1, ...rows.map(({ position }) => position)) + 1;
}

export function toImage(photo: Photo, baseUrl: string): ImageResponse {
  return {
    id: photo.id,
    url: `${baseUrl}${PUBLIC_PHOTOS}${photo.path}`,
    // Not made small here.
    thumbnailUrl: `${baseUrl}${PUBLIC_PHOTOS}${photo.path}`,
    width: photo.width,
    height: photo.height,
    alt: { ...photo.alt },
  };
}

export function findPhoto(state: State, id: string): Photo | undefined {
  return state.photos.find((photo) => photo.id === id);
}

export function photosOf(
  state: State,
  ids: readonly string[],
  baseUrl: string,
): ImageResponse[] {
  return ids.flatMap((id) => {
    const photo = findPhoto(state, id);

    return photo ? [toImage(photo, baseUrl)] : [];
  });
}

/** Lowercase ids of photos that all exist, or `400` on `imageIds`. */
export function existingPhotos(
  state: State,
  imageIds: readonly string[],
): string[] {
  const ids = imageIds.map((id) => id.toLowerCase());

  if (ids.some((id) => !findPhoto(state, id))) {
    throw new ApiError(
      ERROR_CODES.validationFailed,
      "One of the photos does not exist.",
      { imageIds: FIELD_CODES.invalid },
    );
  }

  return ids;
}

/** Refuses a list that repeats, misses or invents any id. */
export function completeOrder(
  ids: readonly string[],
  rows: readonly { id: string }[],
): string[] {
  const known = new Set(rows.map(({ id }) => id));
  const wanted = new Set(ids.map((id) => id.toLowerCase()));

  if (
    wanted.size !== ids.length ||
    wanted.size !== known.size ||
    [...wanted].some((id) => !known.has(id))
  ) {
    throw new ApiError(
      ERROR_CODES.conflict,
      "The list has changed. Load it again.",
      { ids: FIELD_CODES.invalid },
    );
  }

  return [...wanted];
}

const SLUG_MAX = 60;

export function freeSlug(
  name: string,
  rows: readonly { slug: string }[],
): string {
  const base =
    name
      .normalize("NFD")
      .replace(/\p{M}/gu, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .slice(0, SLUG_MAX)
      .replace(/^-+|-+$/g, "") || "design";
  const taken = new Set(rows.map(({ slug }) => slug));
  let slug = base;

  for (let number = 2; taken.has(slug); number += 1) {
    slug = `${base}-${number}`;
  }

  return slug;
}
