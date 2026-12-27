import { imageUpdate } from "@/contracts/admin-v1";

/** Longest side of what is uploaded, in pixels. */
export const PHOTO_MAX_SIDE = 1600;
/** The server refuses anything smaller on either side. */
export const PHOTO_MIN_SIDE = 200;
export const PHOTO_JPEG_QUALITY = 0.85;
/** Width to height of every photo of the site. */
export const PHOTO_CROP: [number, number] = [4, 5];

export const PHOTO_CONTENT_TYPE = "image/jpeg";

/** Read from the contract, so that the limit is written once. */
export const altMaxLength =
  imageUpdate.shape.alt.shape.es.maxLength ?? undefined;
