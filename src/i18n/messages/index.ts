import { collections } from "@/i18n/messages/collections";
import { common } from "@/i18n/messages/common";
import { dev } from "@/i18n/messages/dev";
import { errors } from "@/i18n/messages/errors";
import { gallery } from "@/i18n/messages/gallery";
import { photos } from "@/i18n/messages/photos";
import { products } from "@/i18n/messages/products";
import { session } from "@/i18n/messages/session";
import { settings } from "@/i18n/messages/settings";
import { site } from "@/i18n/messages/site";
import type { Locale } from "@/i18n/language";

export const messages = {
  es: {
    collections: collections.es,
    common: common.es,
    dev: dev.es,
    errors: errors.es,
    gallery: gallery.es,
    photos: photos.es,
    products: products.es,
    session: session.es,
    settings: settings.es,
    site: site.es,
  },
  en: {
    collections: collections.en,
    common: common.en,
    dev: dev.en,
    errors: errors.en,
    gallery: gallery.en,
    photos: photos.en,
    products: products.en,
    session: session.en,
    settings: settings.en,
    site: site.en,
  },
} satisfies Record<Locale, unknown>;

export type Messages = (typeof messages)[Locale];
