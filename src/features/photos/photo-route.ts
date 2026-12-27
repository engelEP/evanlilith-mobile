import type { Href } from "expo-router";

import { collectionRoute, productRoute, ROUTES } from "@/constants/routes";
import { parseItemId } from "@/lib/item-id";

const itemRoutes: Record<string, (id: string) => Href> = {
  products: productRoute,
  collections: collectionRoute,
};

/** The screens with a photo field. Anything else in a stored file is refused. */
export function parsePhotoRoute(pathname: string): Href | null {
  if (pathname === ROUTES.gallery) return ROUTES.gallery;
  const [start, section = "", id, ...rest] = pathname.split("/");
  const itemId = parseItemId(id);
  if (start !== "" || rest.length > 0 || itemId === null) return null;
  if (!Object.hasOwn(itemRoutes, section)) return null;
  return itemRoutes[section]?.(itemId) ?? null;
}
