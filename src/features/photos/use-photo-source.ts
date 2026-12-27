import * as ImagePicker from "expo-image-picker";
import { usePathname } from "expo-router";
import { useState } from "react";

import { pendingPick } from "@/features/photos/pending-pick";
import { PHOTO_CROP } from "@/features/photos/photo-limits";
import {
  PhotoError,
  processPhoto,
  type PhotoProblem,
} from "@/features/photos/process-photo";
import { putUnfinished } from "@/features/photos/unfinished-store";

export type PhotoSource = "camera" | "library";

export type SourceProblem = PhotoProblem | "pickFailed";

export const PICKER_OPTIONS: ImagePicker.ImagePickerOptions = {
  mediaTypes: ["images"],
  allowsEditing: true,
  aspect: PHOTO_CROP,
  exif: false,
};

/** Processes a picked file and keeps it for the form of `slot`. */
export async function keepPicked(slot: string, uri: string): Promise<void> {
  const processed = await processPhoto(uri);
  putUnfinished(slot, {
    uri: processed,
    alt: { es: "", en: "" },
    state: { step: "upload" },
  });
}

/** The camera and the gallery of the phone, ending in an unfinished photo. */
export function usePhotoSource(slot: string, onReady: () => void) {
  const route = usePathname();
  const [busy, setBusy] = useState<PhotoSource | null>(null);
  const [problem, setProblem] = useState<SourceProblem | null>(null);
  const [denied, setDenied] = useState<{ canAskAgain: boolean } | null>(null);

  async function launch(source: PhotoSource) {
    if (source === "camera") {
      const permission = await ImagePicker.requestCameraPermissionsAsync();
      if (!permission.granted) {
        setDenied({ canAskAgain: permission.canAskAgain });
        return null;
      }
    }
    pendingPick.write({ slot, route });
    try {
      return source === "camera"
        ? await ImagePicker.launchCameraAsync(PICKER_OPTIONS)
        : await ImagePicker.launchImageLibraryAsync(PICKER_OPTIONS);
    } finally {
      pendingPick.remove();
    }
  }

  async function pick(source: PhotoSource) {
    if (busy) return;
    setBusy(source);
    setProblem(null);
    setDenied(null);
    try {
      const result = await launch(source);
      const asset = result?.assets?.[0];
      if (asset) {
        await keepPicked(slot, asset.uri);
        onReady();
      }
    } catch (error) {
      setProblem(error instanceof PhotoError ? error.problem : "pickFailed");
    } finally {
      setBusy(null);
    }
  }

  return {
    busy,
    problem,
    denied,
    dismissDenied: () => setDenied(null),
    pick,
  };
}
