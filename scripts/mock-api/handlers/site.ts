/** The endpoints about the site and the session: gallery, settings and more. */
import { z } from "zod";

import {
  configResponse,
  galleryUpdate,
  imageListResponse,
  meResponse,
  settingsResponse,
  settingsUpdate,
} from "../../../src/contracts/admin-v1.ts";

import { ADMIN_ACCOUNT, PUBLISHABLE_KEY } from "../accounts.ts";
import { defineRoute } from "../route.ts";
import { existingPhotos, photosOf } from "../state.ts";

const nothing = z.strictObject({});

export const siteRoutes = [
  defineRoute({
    method: "GET",
    path: "/config",
    isPublic: true,
    input: nothing,
    output: configResponse,
    handle: ({ baseUrl }) => ({
      supabaseUrl: baseUrl,
      supabasePublishableKey: PUBLISHABLE_KEY,
    }),
  }),
  defineRoute({
    method: "GET",
    path: "/me",
    input: nothing,
    output: meResponse,
    handle: () => ({ id: ADMIN_ACCOUNT.id }),
  }),
  defineRoute({
    method: "GET",
    path: "/gallery",
    input: nothing,
    output: imageListResponse,
    handle: ({ state, baseUrl }) => ({
      images: photosOf(state, state.gallery, baseUrl),
    }),
  }),
  defineRoute({
    method: "PUT",
    path: "/gallery",
    input: galleryUpdate,
    output: imageListResponse,
    handle: ({ state, baseUrl, body }) => {
      state.gallery = existingPhotos(state, body.imageIds);

      return { images: photosOf(state, state.gallery, baseUrl) };
    },
  }),
  defineRoute({
    method: "GET",
    path: "/settings",
    input: nothing,
    output: settingsResponse,
    handle: ({ state }) => state.settings,
  }),
  defineRoute({
    method: "PATCH",
    path: "/settings",
    input: settingsUpdate,
    output: settingsResponse,
    handle: ({ state, body }) => {
      state.settings = {
        contact: { ...state.settings.contact, ...body.contact },
        texts: { ...state.settings.texts, ...body.texts },
      };

      return state.settings;
    },
  }),
];
