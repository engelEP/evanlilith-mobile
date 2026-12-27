import { randomUUID } from "node:crypto";

import { z } from "zod";

import {
  categoryCreate,
  categoryListResponse,
  categoryOrder,
  categoryResponse,
  categoryUpdate,
  ERROR_CODES,
  FIELD_CODES,
} from "../../../src/contracts/admin-v1.ts";
import type {
  CategoryResponse,
  CategoryUpdate,
} from "../../../src/contracts/admin-v1.ts";

import { ApiError, notFound } from "../api-error.ts";
import { defineRoute } from "../route.ts";
import {
  completeOrder,
  existingPhotos,
  freeSlug,
  inOrder,
  nextPosition,
  photosOf,
} from "../state.ts";
import type { Category, State } from "../state.ts";

const nothing = z.strictObject({});

function toResponse(
  state: State,
  { imageIds, position: _position, ...category }: Category,
  baseUrl: string,
): CategoryResponse {
  return {
    ...category,
    images: photosOf(state, imageIds, baseUrl),
    productCount: state.products.filter(
      (product) => product.categoryId === category.id,
    ).length,
  };
}

function list(state: State, baseUrl: string) {
  return {
    categories: inOrder(state.categories).map((row) =>
      toResponse(state, row, baseUrl),
    ),
  };
}

function find(state: State, id: string): Category {
  const category = state.categories.find((row) => row.id === id);

  if (!category) {
    throw notFound();
  }

  return category;
}

function change(
  state: State,
  category: Category,
  { name, description, theme, imageIds }: CategoryUpdate,
): void {
  const ids = imageIds && existingPhotos(state, imageIds);

  Object.assign(category, {
    name: name ?? category.name,
    description: description ?? category.description,
    theme: theme ?? category.theme,
    imageIds: ids ?? category.imageIds,
  });
}

export const categoryRoutes = [
  defineRoute({
    method: "GET",
    path: "/categories",
    input: nothing,
    output: categoryListResponse,
    handle: ({ state, baseUrl }) => list(state, baseUrl),
  }),
  defineRoute({
    method: "POST",
    path: "/categories",
    input: categoryCreate,
    output: categoryResponse,
    status: 201,
    handle: ({ state, baseUrl, body }) => {
      const id = body.id?.toLowerCase() ?? randomUUID();
      const sentBefore = state.categories.find((row) => row.id === id);

      if (sentBefore) {
        change(state, sentBefore, body);

        return toResponse(state, sentBefore, baseUrl);
      }

      const category: Category = {
        id,
        slug: freeSlug(body.name.es, state.categories),
        name: body.name,
        description: body.description,
        theme: body.theme,
        imageIds: existingPhotos(state, body.imageIds),
        position: nextPosition(state.categories),
      };

      state.categories.push(category);

      return toResponse(state, category, baseUrl);
    },
  }),
  defineRoute({
    method: "PUT",
    path: "/categories/order",
    input: categoryOrder,
    output: categoryListResponse,
    handle: ({ state, baseUrl, body }) => {
      for (const [position, id] of completeOrder(
        body.ids,
        state.categories,
      ).entries()) {
        find(state, id).position = position;
      }

      return list(state, baseUrl);
    },
  }),
  defineRoute({
    method: "PATCH",
    path: "/categories/:id",
    input: categoryUpdate,
    output: categoryResponse,
    handle: ({ state, baseUrl, id, body }) => {
      const category = find(state, id);

      change(state, category, body);

      return toResponse(state, category, baseUrl);
    },
  }),
  defineRoute({
    method: "DELETE",
    path: "/categories/:id",
    input: nothing,
    output: nothing,
    handle: ({ state, id }) => {
      find(state, id);

      if (state.products.some((product) => product.categoryId === id)) {
        throw new ApiError(
          ERROR_CODES.conflict,
          "The collection still has products.",
          { id: FIELD_CODES.inUse },
        );
      }

      state.categories = state.categories.filter((row) => row.id !== id);

      return {};
    },
  }),
];
