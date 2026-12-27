import type { Href } from "expo-router";

/** `id` of the route of an item that does not exist yet. */
export const NEW_ITEM = "new";

export const ROUTES = {
  signIn: "/sign-in",
  products: "/",
  productOrder: "/products/order",
  collections: "/collections",
  collectionOrder: "/collections/order",
  gallery: "/gallery",
  site: "/site",
  settings: "/settings",
} as const satisfies Record<string, Href>;

export const productRoute = (id: string): Href => ({
  pathname: "/products/[id]",
  params: { id },
});

export const collectionRoute = (id: string): Href => ({
  pathname: "/collections/[id]",
  params: { id },
});
