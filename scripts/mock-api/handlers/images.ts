import { randomUUID } from "node:crypto";

import {
  ERROR_CODES,
  FIELD_CODES,
  imageCreate,
  imageFilter,
  imagePageResponse,
  imageResponse,
  imageUpdate,
  uploadCreate,
  uploadResponse,
} from "../../../src/contracts/admin-v1.ts";

import { ApiError, notFound } from "../api-error.ts";
import { photoInfo } from "../image-size.ts";
import { defineRoute } from "../route.ts";
import { findPhoto, pageOf, toImage } from "../state.ts";
import type { Photo } from "../state.ts";
import { uploadAddress } from "../storage.ts";

/* What the website keeps of a photo. */
const MAX_SIDE = 1600;
const MIN_SIDE = 200;

export const imageRoutes = [
  defineRoute({
    method: "POST",
    path: "/uploads",
    input: uploadCreate,
    output: uploadResponse,
    status: 201,
    handle: ({ state, baseUrl, body }) => {
      const extension = body.contentType === "image/jpeg" ? "jpg" : "webp";
      const uploadPath = `uploads/${randomUUID()}.${extension}`;
      const token = randomUUID();

      state.uploads.set(uploadPath, { token, used: false });

      return { uploadPath, url: uploadAddress(baseUrl, uploadPath, token) };
    },
  }),
  defineRoute({
    method: "GET",
    path: "/images",
    input: imageFilter,
    output: imagePageResponse,
    handle: ({ state, baseUrl, body }) => {
      const { rows, nextCursor } = pageOf(state.photos, body);

      return { images: rows.map((row) => toImage(row, baseUrl)), nextCursor };
    },
  }),
  defineRoute({
    method: "POST",
    path: "/images",
    input: imageCreate,
    output: imageResponse,
    status: 201,
    handle: ({ state, baseUrl, body }) => {
      const file = state.files.get(body.uploadPath);
      const info = file && photoInfo(file.data);
      const scale = info
        ? Math.min(1, MAX_SIDE / Math.max(info.width, info.height))
        : 0;
      const width = Math.round((info?.width ?? 0) * scale);
      const height = Math.round((info?.height ?? 0) * scale);

      // Used or unusable, the upload does not stay.
      state.files.delete(body.uploadPath);

      if (!file || !info || Math.min(width, height) < MIN_SIDE) {
        throw new ApiError(
          ERROR_CODES.validationFailed,
          "The file is missing or is not a valid photo.",
          { uploadPath: FIELD_CODES.invalid },
        );
      }

      const extension = info.type === "image/jpeg" ? "jpg" : "webp";
      const photo: Photo = {
        id: randomUUID(),
        path: `photos/${randomUUID()}.${extension}`,
        width,
        height,
        alt: body.alt,
        createdAt: Date.now(),
      };

      state.files.set(photo.path, { contentType: info.type, data: file.data });
      state.photos.push(photo);

      return toImage(photo, baseUrl);
    },
  }),
  defineRoute({
    method: "PATCH",
    path: "/images/:id",
    input: imageUpdate,
    output: imageResponse,
    handle: ({ state, baseUrl, id, body }) => {
      const photo = findPhoto(state, id);

      if (!photo) {
        throw notFound();
      }

      photo.alt = body.alt;

      return toImage(photo, baseUrl);
    },
  }),
];
