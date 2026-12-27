import { Directory, File, Paths } from "expo-file-system";
import type { z } from "zod";

export interface JsonFile<T> {
  /** `null` when there is nothing usable. Unreadable content is deleted. */
  read(): T | null;
  write(value: T): void;
  remove(): void;
}

const TEMPORARY_SUFFIX = ".tmp";

/**
 * A file of the app's documents folder. Synchronous on purpose: two writes can
 * never interleave, and a removal cannot be undone by a late write.
 */
export function jsonFile<T>(
  schema: z.ZodType<T>,
  name: string,
  folder?: string,
): JsonFile<T> {
  const directory = () =>
    folder ? new Directory(Paths.document, folder) : Paths.document;
  const file = (fileName: string) => new File(directory(), fileName);

  function remove() {
    for (const fileName of [name, name + TEMPORARY_SUFFIX]) {
      const target = file(fileName);
      if (target.exists) target.delete();
    }
  }

  return {
    read() {
      const target = file(name);
      if (!target.exists) return null;
      try {
        const result = schema.safeParse(JSON.parse(target.textSync()));
        if (result.success) return result.data;
      } catch {
        // Corrupt content is treated like content of an old version.
      }
      remove();
      return null;
    },
    write(value) {
      if (folder) {
        new Directory(Paths.document, folder).create({
          intermediates: true,
          idempotent: true,
        });
      }
      const temporary = file(name + TEMPORARY_SUFFIX);
      temporary.create({ overwrite: true });
      temporary.writeSync(JSON.stringify(value));
      temporary.moveSync(file(name), { overwrite: true });
    },
    remove,
  };
}
