import { randomUUID } from "node:crypto";

import { z } from "zod";

import {
  ERROR_CODES,
  FEATURED_MAX,
  FIELD_CODES,
  productCreate,
  productFilter,
  productListResponse,
  productOrder,
  productPageResponse,
  productResponse,
  productUpdate,
} from "../../../src/contracts/admin-v1.ts";
import type {
  FieldCode,
  ProductResponse,
  ProductUpdate,
} from "../../../src/contracts/admin-v1.ts";

import { ApiError, notFound } from "../api-error.ts";
import { defineRoute } from "../route.ts";
import {
  completeOrder,
  findPhoto,
  freeSlug,
  inOrder,
  nextPosition,
  pageOf,
  toImage,
} from "../state.ts";
import type { Product, State } from "../state.ts";

const noInput = z.strictObject({});

function toResponse(
  state: State,
  { imageId, position: _position, createdAt: _createdAt, ...product }: Product,
  baseUrl: string,
): ProductResponse {
  const photo = imageId ? findPhoto(state, imageId) : undefined;

  return { ...product, image: photo ? toImage(photo, baseUrl) : null };
}

const isFeatured = ({ featured, status }: Product) =>
  featured && status !== "ARCHIVED";

function listFeatured(state: State, baseUrl: string) {
  return {
    products: inOrder(state.products.filter(isFeatured)).map((row) =>
      toResponse(state, row, baseUrl),
    ),
  };
}

const plain = (text: string) =>
  text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

function matches({ name }: Product, search: string): boolean {
  const names = plain(`${name.es} ${name.en}`);

  return plain(search)
    .split(/\s+/)
    .every((word) => names.includes(word));
}

function find(state: State, id: string): Product {
  const product = state.products.find((row) => row.id === id);

  if (!product) {
    throw notFound();
  }

  return product;
}

/** As the database stores a price: two decimals and no leading zeros. */
function toPrice(price: NonNullable<ProductUpdate["price"]>) {
  const [units = "0", decimals = ""] = price.amount.split(".");

  return {
    amount: `${units.replace(/^0+(?=\d)/, "")}.${decimals.padEnd(2, "0")}`,
    currency: price.currency,
  };
}

function assertReferences(
  state: State,
  { categoryId, imageId }: Pick<ProductUpdate, "categoryId" | "imageId">,
): void {
  const fields: Record<string, FieldCode> = {};

  if (
    categoryId &&
    !state.categories.some((row) => row.id === categoryId.toLowerCase())
  ) {
    fields.categoryId = FIELD_CODES.invalid;
  }

  if (imageId && !findPhoto(state, imageId.toLowerCase())) {
    fields.imageId = FIELD_CODES.invalid;
  }

  if (Object.keys(fields).length > 0) {
    throw new ApiError(
      ERROR_CODES.validationFailed,
      "The collection or the photo does not exist.",
      fields,
    );
  }
}

/** A copy of the product with the changes that were sent. */
function changed(product: Product, changes: ProductUpdate): Product {
  const { name, description, price, imageId, categoryId } = changes;

  return {
    ...product,
    name: {
      es: name?.es ?? product.name.es,
      en: name?.en ?? product.name.en,
    },
    description: {
      es: description?.es ?? product.description.es,
      en: description?.en ?? product.description.en,
    },
    price: price === undefined ? product.price : price ? toPrice(price) : null,
    imageId:
      imageId === undefined
        ? product.imageId
        : (imageId?.toLowerCase() ?? null),
    categoryId: categoryId?.toLowerCase() ?? product.categoryId,
    featured: changes.featured ?? product.featured,
    status: changes.status ?? product.status,
    updatedAt: new Date().toISOString(),
  };
}

function missingToPublish(
  state: State,
  product: Product,
): Record<string, FieldCode> {
  const photo = product.imageId ? findPhoto(state, product.imageId) : undefined;
  const texts: Record<string, string> = {
    "name.es": product.name.es,
    "name.en": product.name.en,
    "description.es": product.description.es,
    "description.en": product.description.en,
    ...(photo
      ? { "image.alt.es": photo.alt.es, "image.alt.en": photo.alt.en }
      : { image: "" }),
  };

  return Object.fromEntries(
    Object.entries(texts)
      .filter(([, text]) => text.trim() === "")
      .map(([field]) => [field, FIELD_CODES.required]),
  );
}

/** Checks the whole change before anything is saved. */
function save(state: State, product: Product, changes: ProductUpdate): void {
  assertReferences(state, changes);

  const updated = changed(product, changes);

  if (isFeatured(updated) && !isFeatured(product)) {
    if (state.products.filter(isFeatured).length >= FEATURED_MAX) {
      throw new ApiError(
        ERROR_CODES.conflict,
        `Only ${FEATURED_MAX} products can be featured.`,
        { featured: FIELD_CODES.limit },
      );
    }

    updated.position = nextPosition(state.products);
  }

  if (updated.status === "PUBLISHED") {
    const missing = missingToPublish(state, updated);

    if (Object.keys(missing).length > 0) {
      throw new ApiError(
        ERROR_CODES.notPublishable,
        "The product is not complete.",
        missing,
      );
    }
  }

  Object.assign(product, updated);
}

export const productRoutes = [
  defineRoute({
    method: "GET",
    path: "/products",
    input: productFilter,
    output: productPageResponse,
    handle: ({ state, baseUrl, body }) => {
      const { status, search = "" } = body;
      const { rows, nextCursor } = pageOf(
        state.products.filter(
          (product) =>
            (!status || product.status === status) && matches(product, search),
        ),
        body,
      );

      return {
        products: rows.map((row) => toResponse(state, row, baseUrl)),
        nextCursor,
      };
    },
  }),
  defineRoute({
    method: "GET",
    path: "/products/featured",
    input: noInput,
    output: productListResponse,
    handle: ({ state, baseUrl }) => listFeatured(state, baseUrl),
  }),
  defineRoute({
    method: "POST",
    path: "/products",
    input: productCreate,
    output: productResponse,
    status: 201,
    handle: ({ state, baseUrl, body }) => {
      const { id, name, categoryId, ...rest } = body;
      const wanted = id?.toLowerCase() ?? randomUUID();
      const sentBefore = state.products.find((row) => row.id === wanted);

      if (sentBefore) {
        save(state, sentBefore, { name, categoryId, ...rest });

        return toResponse(state, sentBefore, baseUrl);
      }

      assertReferences(state, { categoryId });

      const product: Product = {
        id: wanted,
        slug: freeSlug(name.es, state.products),
        name: { es: name.es, en: name.en ?? "" },
        description: { es: "", en: "" },
        price: null,
        featured: false,
        status: "DRAFT",
        categoryId: categoryId.toLowerCase(),
        imageId: null,
        position: nextPosition(state.products),
        createdAt: Date.now(),
        updatedAt: new Date().toISOString(),
      };

      save(state, product, { featured: true, ...rest });
      state.products.push(product);

      return toResponse(state, product, baseUrl);
    },
  }),
  defineRoute({
    method: "PUT",
    path: "/products/order",
    input: productOrder,
    output: productListResponse,
    handle: ({ state, baseUrl, body }) => {
      const updatedAt = new Date().toISOString();

      for (const [position, id] of completeOrder(
        body.ids,
        state.products.filter(isFeatured),
      ).entries()) {
        Object.assign(find(state, id), { position, updatedAt });
      }

      return listFeatured(state, baseUrl);
    },
  }),
  defineRoute({
    method: "GET",
    path: "/products/:id",
    input: noInput,
    output: productResponse,
    handle: ({ state, baseUrl, id }) =>
      toResponse(state, find(state, id), baseUrl),
  }),
  defineRoute({
    method: "PATCH",
    path: "/products/:id",
    input: productUpdate,
    output: productResponse,
    handle: ({ state, baseUrl, id, body }) => {
      const product = find(state, id);

      save(state, product, body);

      return toResponse(state, product, baseUrl);
    },
  }),
];
