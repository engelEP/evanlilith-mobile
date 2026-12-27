/** A small fake of Supabase Storage: one-time uploads and public photos. */
import type { IncomingMessage } from "node:http";

import { PHOTO_MAX_BYTES, PHOTO_TYPES } from "../../src/contracts/admin-v1.ts";

import { json, mediaType, readBody } from "./http.ts";
import type { Reply } from "./http.ts";
import { BUCKET, PUBLIC_PHOTOS } from "./state.ts";
import type { State } from "./state.ts";

export const STORAGE_BASE = "/storage/v1";
export const UPLOADS_PATH = `${STORAGE_BASE}/object/upload/sign/${BUCKET}/`;

export function uploadAddress(
  baseUrl: string,
  uploadPath: string,
  token: string,
): string {
  return `${baseUrl}${UPLOADS_PATH}${uploadPath}?token=${token}`;
}

/** Errors in the shape of Supabase Storage. */
export function storageError(status: number, error: string, message: string) {
  return json({ statusCode: String(status), error, message }, status);
}

export async function handleStorage(
  request: IncomingMessage,
  url: URL,
  state: State,
): Promise<Reply> {
  if (request.method === "GET" && url.pathname.startsWith(PUBLIC_PHOTOS)) {
    const path = url.pathname.slice(PUBLIC_PHOTOS.length);
    // Uploads are not public.
    const file = path.startsWith("photos/") ? state.files.get(path) : undefined;

    return file
      ? { status: 200, contentType: file.contentType, body: file.data }
      : storageError(404, "not_found", "Object not found");
  }

  if (request.method !== "PUT" || !url.pathname.startsWith(UPLOADS_PATH)) {
    return storageError(404, "not_found", "Not found");
  }

  // The session token must never come here: this catches that bug in the app.
  if (request.headers.authorization !== undefined) {
    return storageError(
      400,
      "AuthorizationNotAllowed",
      "Do not send the session token to the upload address",
    );
  }

  const path = url.pathname.slice(UPLOADS_PATH.length);
  const upload = state.uploads.get(path);

  if (!upload || url.searchParams.get("token") !== upload.token) {
    return storageError(400, "InvalidSignature", "Invalid upload token");
  }

  const type = mediaType(request);

  if (!PHOTO_TYPES.some((allowed) => allowed === type) || !type) {
    return storageError(415, "invalid_mime_type", "Send a JPEG or a WebP");
  }

  const data = await readBody(request, PHOTO_MAX_BYTES);

  if (!data) {
    return storageError(413, "Payload too large", "The file is over 5 MB");
  }

  // Checked after reading, so two uploads at once cannot both pass.
  if (upload.used) {
    return storageError(409, "Duplicate", "The resource already exists");
  }

  upload.used = true;
  state.files.set(path, { contentType: type, data });

  return json({ Key: `${BUCKET}/${path}` });
}
