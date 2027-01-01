import { Directory, Paths } from "expo-file-system";
import { z } from "zod";

import { jsonFile } from "@/lib/json-file";

/** Everything in it is unfinished work, and signing out deletes it. */
export const DRAFTS_FOLDER = "drafts";

/** One key per form. Drafts hold texts and local photo addresses, never tokens. */
export const draftKeys = {
  product: (id: string) => `product:${id}`,
  category: (id: string) => `category:${id}`,
  gallery: "gallery",
  site: (panel: string) => `site:${panel}`,
} as const;

function draftFile<T>(key: string, schema: z.ZodType<T>) {
  const name = `${key.replace(/[^a-zA-Z0-9-]/g, "_")}.json`;
  return jsonFile(schema, name, DRAFTS_FOLDER);
}

export function readDraft<T>(key: string, schema: z.ZodType<T>): T | null {
  return draftFile(key, schema).read();
}

export function saveDraft(key: string, value: unknown): void {
  draftFile(key, z.unknown()).write(value);
}

export function removeDraft(key: string): void {
  draftFile(key, z.unknown()).remove();
}

export function removeAllDrafts(): void {
  const folder = new Directory(Paths.document, DRAFTS_FOLDER);
  if (folder.exists) folder.delete();
}
