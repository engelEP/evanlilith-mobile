/** Stand-in for `expo-image-manipulator` that only tracks sizes. */
import { files } from "@/features/photos/test-support/fake-photo-files";

interface Picture {
  width: number;
  height: number;
}

/** Size of each source file, as seen after the rotation of EXIF. */
export const pictures = new Map<string, Picture>();
export const operations: unknown[] = [];

export const SaveFormat = { JPEG: "jpeg" };

let saved = 0;

function image({ width, height }: Picture) {
  return {
    width,
    height,
    saveAsync: async (options: unknown) => {
      saved += 1;
      const uri = `file:///cache/saved-${saved}.jpg`;
      files.set(uri, "jpeg");
      operations.push({ save: options });
      return { uri, width, height };
    },
  };
}

export const ImageManipulator = {
  manipulate(source: string | Picture) {
    let size =
      typeof source === "string" ? pictures.get(source) : { ...source };
    const context = {
      crop(rect: Picture) {
        operations.push({ crop: rect });
        size = { width: rect.width, height: rect.height };
        return context;
      },
      resize(next: Picture) {
        operations.push({ resize: next });
        size = next;
        return context;
      },
      renderAsync: async () => {
        if (!size) throw new Error("unreadable");
        return image(size);
      },
    };
    return context;
  },
};
