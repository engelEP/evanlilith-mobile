import { z } from "zod";

import {
  FIELD_CODES,
  settingsUpdate,
  type FieldCode,
  type SettingsResponse,
  type SettingsUpdate,
} from "@/contracts/admin-v1";
import {
  CHANNELS,
  normalizeContact,
  type Channel,
} from "@/features/site/contact";
import { LOCALES, type Locale } from "@/i18n/language";
import { fieldErrors } from "@/lib/field-errors";

export type TextKey = keyof SettingsResponse["texts"];

export const TEXT_KEYS = [
  "heroTitle",
  "heroText",
  "aboutText",
] as const satisfies readonly TextKey[];

/** What is edited and saved together: each text, and all the channels. */
export const SITE_PANELS = [...TEXT_KEYS, "contact"] as const;

export type SitePanelId = (typeof SITE_PANELS)[number];

const localized = z.object({ es: z.string(), en: z.string() });
const channel = z.string();

/** The fields as typed: they may be incomplete. Also the shape of the draft. */
export const siteSchema = z.object({
  contact: z.object({
    whatsappNumber: channel,
    email: channel,
    instagramUrl: channel,
    facebookUrl: channel,
    tiktokUrl: channel,
  }),
  texts: z.object({
    heroTitle: localized,
    heroText: localized,
    aboutText: localized,
  }),
});

export type SiteValues = z.infer<typeof siteSchema>;

export type FieldPath = `contact.${Channel}` | `texts.${TextKey}.${Locale}`;

/** In the order of the screen. */
export function fieldPaths(panel: SitePanelId): readonly FieldPath[] {
  return panel === "contact"
    ? CHANNELS.map((name) => `contact.${name}` as const)
    : LOCALES.map((locale) => `texts.${panel}.${locale}` as const);
}

export function toFormValues({ contact, texts }: SettingsResponse): SiteValues {
  return {
    contact: {
      whatsappNumber: contact.whatsappNumber ?? "",
      email: contact.email ?? "",
      instagramUrl: contact.instagramUrl ?? "",
      facebookUrl: contact.facebookUrl ?? "",
      tiktokUrl: contact.tiktokUrl ?? "",
    },
    texts: {
      heroTitle: { ...texts.heroTitle },
      heroText: { ...texts.heroText },
      aboutText: { ...texts.aboutText },
    },
  };
}

export interface SiteChanges {
  /** Only what differs. Send it when `errors` is empty. */
  update: SettingsUpdate;
  errors: Record<string, FieldCode>;
  changed: boolean;
}

/** Of one panel. Untouched values are neither sent nor checked. */
export function siteChanges(
  panel: SitePanelId,
  base: SiteValues,
  values: SiteValues,
): SiteChanges {
  const contact: NonNullable<SettingsUpdate["contact"]> = {};
  const texts: NonNullable<SettingsUpdate["texts"]> = {};
  const errors: Record<string, FieldCode> = {};

  for (const name of panel === "contact" ? CHANNELS : []) {
    const before = base.contact[name].trim();
    const typed = values.contact[name];
    if (typed.trim() === before) continue;
    const value = normalizeContact(name, typed);
    if (value === undefined) errors[`contact.${name}`] = FIELD_CODES.invalid;
    else if (value !== (before || null)) contact[name] = value;
  }

  if (panel !== "contact") {
    const before = base.texts[panel];
    const es = values.texts[panel].es.trim();
    const en = values.texts[panel].en.trim();
    if (es !== before.es.trim() || en !== before.en.trim()) {
      texts[panel] = { es, en };
    }
  }

  const update: SettingsUpdate = {};
  if (Object.keys(contact).length > 0) update.contact = contact;
  if (Object.keys(texts).length > 0) update.texts = texts;
  const sends = Object.keys(update).length > 0;
  if (sends) Object.assign(errors, fieldErrors(settingsUpdate, update));

  return { update, errors, changed: sends || Object.keys(errors).length > 0 };
}
