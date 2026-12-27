import type { ProductResponse } from "@/contracts/admin-v1";

/** What the server filters by. */
export interface ProductQuery {
  status?: ProductResponse["status"];
  search?: string;
}

const products = ["products"] as const;
const productPages = [...products, "pages"] as const;

export const queryKeys = {
  products: {
    all: products,
    pages: productPages,
    page: ({ status, search }: ProductQuery) =>
      [...productPages, { status, search: search || undefined }] as const,
    featured: [...products, "featured"],
    detail: (id: string) => [...products, "detail", id] as const,
  },
  categories: ["categories"],
  gallery: ["gallery"],
  images: ["images"],
  settings: ["settings"],
} as const;
