import { z } from "zod";

import { NEW_ITEM } from "@/constants/routes";

const itemId = z.union([z.literal(NEW_ITEM), z.guid()]);

/** The id of a route parameter, or `null` if it cannot be one. */
export function parseItemId(value: unknown): string | null {
  return itemId.safeParse(value).data ?? null;
}
