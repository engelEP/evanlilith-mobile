import { Directory, File, Paths } from "expo-file-system";

import { DRAFTS_FOLDER } from "@/lib/drafts";

const FOLDER = "photos";

const folder = () => new Directory(Paths.document, DRAFTS_FOLDER, FOLDER);

/** Moves a processed file out of the cache, which Android may empty. */
export function keepPhoto(uri: string): string {
  folder().create({ intermediates: true, idempotent: true });
  const name = `${Date.now()}-${Math.floor(Math.random() * 1e9)}.jpg`;
  const target = new File(folder(), name);
  new File(uri).moveSync(target);
  return target.uri;
}

/** A file that stays behind is untidy, but no reason to fail. */
export function deletePhotoFile(uri: string): void {
  try {
    const file = new File(uri);
    if (file.exists) file.delete();
  } catch {
    // Removed on a later start.
  }
}

/** Temporary files of the picker and the manipulator. */
export function deleteIfCached(uri: string): void {
  if (uri.startsWith(Paths.cache.uri)) deletePhotoFile(uri);
}

/** Deletes kept photos that no unfinished upload points to. */
export function removeLeftovers(used: ReadonlySet<string>): void {
  try {
    const kept = folder();
    if (!kept.exists) return;
    for (const entry of kept.list()) {
      if (!used.has(entry.uri)) deletePhotoFile(entry.uri);
    }
  } catch {
    // Tried again on the next start.
  }
}
