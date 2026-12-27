import { PHOTO_CROP } from "@/features/photos/photo-limits";

export interface Size {
  width: number;
  height: number;
}

export interface CropRect extends Size {
  originX: number;
  originY: number;
}

/**
 * The centred 4:5 part of a picture, or `null` if it already is 4:5. The size is
 * the one seen on screen, after the rotation of EXIF.
 */
export function centerCrop({ width, height }: Size): CropRect | null {
  const [ratioWidth, ratioHeight] = PHOTO_CROP;
  const excess = width * ratioHeight - height * ratioWidth;
  if (excess === 0) return null;

  const cropped =
    excess > 0
      ? { width: Math.round((height * ratioWidth) / ratioHeight), height }
      : {
          width,
          height: Math.min(
            height,
            Math.round((width * ratioHeight) / ratioWidth),
          ),
        };
  return {
    originX: Math.floor((width - cropped.width) / 2),
    originY: Math.floor((height - cropped.height) / 2),
    ...cropped,
  };
}

/** Scaled down so that neither side passes `maxSide`. Never enlarged. */
export function fitWithin({ width, height }: Size, maxSide: number): Size {
  const scale = Math.min(1, maxSide / Math.max(width, height));
  return {
    width: Math.round(width * scale),
    height: Math.round(height * scale),
  };
}
