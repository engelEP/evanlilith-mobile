/** The admin API: checks each request in the same order as the website. */
import type { IncomingMessage } from "node:http";

import { z } from "zod";

import { ERROR_CODES } from "../../src/contracts/admin-v1.ts";

import { ADMIN_ACCOUNT } from "./accounts.ts";
import { ApiError, notFound } from "./api-error.ts";
import type { Auth } from "./auth.ts";
import { categoryRoutes } from "./handlers/categories.ts";
import { imageRoutes } from "./handlers/images.ts";
import { productRoutes } from "./handlers/products.ts";
import { siteRoutes } from "./handlers/site.ts";
import {
  html,
  json,
  JSON_TYPE,
  mediaType,
  parseJson,
  readBody,
} from "./http.ts";
import type { Reply } from "./http.ts";
import type { Route } from "./route.ts";
import type { State } from "./state.ts";

export const API_BASE = "/api/admin/v1";
const BODY_MAX_BYTES = 64 * 1024;
/** Methods whose input is the query, as they have no body. */
const QUERY_METHODS = ["GET", "DELETE"];

const ROUTES: readonly Route[] = [
  ...siteRoutes,
  ...productRoutes,
  ...categoryRoutes,
  ...imageRoutes,
];

/** Routes of one path. A fixed segment wins over `:id`, as in Next.js. */
function match(path: string): { routes: Route[]; id: string } {
  const exact = ROUTES.filter((route) => route.path === path);

  if (exact.length > 0) {
    return { routes: exact, id: "" };
  }

  const found = /^(\/[^/]+)\/([^/]+)$/.exec(path);

  return found
    ? {
        routes: ROUTES.filter((route) => route.path === `${found[1]}/:id`),
        id: found[2] ?? "",
      }
    : { routes: [], id: "" };
}

async function readJson(request: IncomingMessage): Promise<unknown> {
  if (mediaType(request) !== JSON_TYPE) {
    throw new ApiError(ERROR_CODES.unsupportedMediaType, "Send JSON.");
  }

  const data = await readBody(request, BODY_MAX_BYTES);

  if (!data) {
    throw new ApiError(ERROR_CODES.tooLarge, "The request is too large.");
  }

  const parsed = parseJson(data);

  if (!parsed) {
    throw new ApiError(ERROR_CODES.invalidJson, "The body is not valid JSON.");
  }

  return parsed.value;
}

interface ApiRequest {
  request: IncomingMessage;
  url: URL;
  baseUrl: string;
  state: State;
  auth: Auth;
}

export async function handleApi({
  request,
  url,
  baseUrl,
  state,
  auth,
}: ApiRequest): Promise<Reply> {
  const { routes, id } = match(url.pathname.slice(API_BASE.length));

  if (routes.length === 0) {
    return html(404);
  }

  const route = routes.find((item) => item.method === request.method);

  if (!route) {
    return { status: 405 };
  }

  try {
    if (!route.isPublic) {
      const userId = auth.userOf(request.headers.authorization);

      if (!userId) {
        throw new ApiError(ERROR_CODES.unauthenticated, "Sign in to continue.");
      }

      if (userId !== ADMIN_ACCOUNT.id) {
        throw new ApiError(ERROR_CODES.forbidden, "This account cannot edit.");
      }
    }

    if (id && !z.guid().safeParse(id).success) {
      throw notFound();
    }

    const raw = QUERY_METHODS.includes(route.method)
      ? Object.fromEntries(url.searchParams)
      : await readJson(request);

    return route.run(raw, { state, baseUrl, id: id.toLowerCase() });
  } catch (error) {
    if (error instanceof ApiError) {
      return json(error.toResponse(), error.status);
    }

    console.error(
      "MOCK BUG:",
      error instanceof Error ? error.stack : "unknown error",
    );

    return json(
      new ApiError(
        ERROR_CODES.unexpected,
        "Something went wrong.",
      ).toResponse(),
      500,
    );
  }
}
