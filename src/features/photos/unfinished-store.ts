import { File } from "expo-file-system";
import { useSyncExternalStore } from "react";
import { z } from "zod";

import {
  deletePhotoFile,
  removeLeftovers,
} from "@/features/photos/photo-files";
import { DRAFTS_FOLDER } from "@/lib/drafts";
import { jsonFile } from "@/lib/json-file";

const uploadState = z.discriminatedUnion("step", [
  /** The file still has to be sent. */
  z.object({ step: z.literal("upload") }),
  /** The file is there: only the photo has to be made. */
  z.object({ step: z.literal("create"), uploadPath: z.string() }),
]);

const unfinished = z.object({
  uri: z.string(),
  alt: z.object({ es: z.string(), en: z.string() }),
  state: uploadState,
});

export type UploadState = z.infer<typeof uploadState>;
export type UnfinishedPhoto = z.infer<typeof unfinished>;

const stored = jsonFile(
  z.record(z.string(), unfinished),
  "unfinished-photos.json",
  DRAFTS_FOLDER,
);

let cache: Record<string, UnfinishedPhoto> | null = null;
const listeners = new Set<() => void>();

function all(): Record<string, UnfinishedPhoto> {
  if (cache) return cache;
  const entries = Object.entries(stored.read() ?? {});
  cache = Object.fromEntries(
    entries.filter(([, photo]) => new File(photo.uri).exists),
  );
  return cache;
}

function save(next: Record<string, UnfinishedPhoto>) {
  cache = next;
  try {
    stored.write(next);
  } catch {
    // A full phone costs the recovery, not the upload.
  }
  for (const listener of listeners) listener();
}

export function readUnfinished(slot: string): UnfinishedPhoto | null {
  return all()[slot] ?? null;
}

/** Keeps a photo for a form, and deletes the file it replaces. */
export function putUnfinished(slot: string, photo: UnfinishedPhoto): void {
  const previous = readUnfinished(slot);
  save({ ...all(), [slot]: photo });
  if (previous && previous.uri !== photo.uri) deletePhotoFile(previous.uri);
}

/** Nothing happens if the slot is empty. */
export function changeUnfinished(
  slot: string,
  change: Partial<Pick<UnfinishedPhoto, "alt" | "state">>,
): void {
  const photo = readUnfinished(slot);
  if (photo) save({ ...all(), [slot]: { ...photo, ...change } });
}

/** After success or discard: forgets the photo and deletes its file. */
export function removeUnfinished(slot: string): void {
  const photo = readUnfinished(slot);
  if (!photo) return;
  const next = { ...all() };
  delete next[slot];
  save(next);
  deletePhotoFile(photo.uri);
}

export function removeUnusedPhotos(): void {
  removeLeftovers(new Set(Object.values(all()).map((photo) => photo.uri)));
}

/** Forgets what is in memory: signing out deletes the files behind it. */
export function forgetUnfinishedCache(): void {
  cache = null;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useUnfinished(slot: string): UnfinishedPhoto | null {
  return useSyncExternalStore(subscribe, () => readUnfinished(slot));
}
