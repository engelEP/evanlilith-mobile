import { File } from "expo-file-system";
import { ImageManipulator, SaveFormat } from "expo-image-manipulator";

import { PHOTO_MAX_BYTES } from "@/contracts/admin-v1";
import { centerCrop, fitWithin } from "@/features/photos/crop";
import { deleteIfCached, keepPhoto } from "@/features/photos/photo-files";
import {
  PHOTO_JPEG_QUALITY,
  PHOTO_MAX_SIDE,
  PHOTO_MIN_SIDE,
} from "@/features/photos/photo-limits";

export type PhotoProblem = "tooSmall" | "tooLarge" | "unreadable";

export class PhotoError extends Error {
  constructor(readonly problem: PhotoProblem) {
    super(problem);
    this.name = "PhotoError";
  }
}

async function render(source: string): Promise<string> {
  // Loading applies the rotation of EXIF, so these sizes are what is seen.
  const original = await ImageManipulator.manipulate(source).renderAsync();
  const context = ImageManipulator.manipulate(original);
  const crop = centerCrop(original);
  if (crop) context.crop(crop);
  const cropped = crop ?? original;
  const size = fitWithin(cropped, PHOTO_MAX_SIDE);
  if (Math.min(size.width, size.height) < PHOTO_MIN_SIDE) {
    throw new PhotoError("tooSmall");
  }
  if (size.width !== cropped.width) context.resize(size);

  const image = await context.renderAsync();
  // Saving again also leaves out the location of the camera.
  const saved = await image.saveAsync({
    compress: PHOTO_JPEG_QUALITY,
    format: SaveFormat.JPEG,
  });
  return saved.uri;
}

/**
 * Makes a picked file into what gets uploaded: 4:5 JPEG, kept in the documents
 * folder. Deletes the temporary files.
 */
export async function processPhoto(source: string): Promise<string> {
  try {
    const rendered = await render(source);
    if (new File(rendered).size > PHOTO_MAX_BYTES) {
      deleteIfCached(rendered);
      throw new PhotoError("tooLarge");
    }
    return keepPhoto(rendered);
  } catch (error) {
    throw error instanceof PhotoError ? error : new PhotoError("unreadable");
  } finally {
    deleteIfCached(source);
  }
}
