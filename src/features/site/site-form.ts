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
export const FIELD_PATHS: readonly FieldPath[] = [
  ...TEXT_KEYS.flatMap((key) =>
    LOCALES.map((locale) => `texts.${key}.${locale}` as const),
  ),
  ...CHANNELS.map((name) => `contact.${name}` as const),
];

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

/** Untouched values are neither sent nor checked. */
export function siteChanges(base: SiteValues, values: SiteValues): SiteChanges {
  const contact: NonNullable<SettingsUpdate["contact"]> = {};
  const texts: NonNullable<SettingsUpdate["texts"]> = {};
  const errors: Record<string, FieldCode> = {};

  for (const name of CHANNELS) {
    const before = base.contact[name].trim();
    const typed = values.contact[name];
    if (typed.trim() === before) continue;
    const value = normalizeContact(name, typed);
    if (value === undefined) errors[`contact.${name}`] = FIELD_CODES.invalid;
    else if (value !== (before || null)) contact[name] = value;
  }

  for (const key of TEXT_KEYS) {
    const before = base.texts[key];
    const es = values.texts[key].es.trim();
    const en = values.texts[key].en.trim();
    if (es !== before.es.trim() || en !== before.en.trim()) {
      texts[key] = { es, en };
    }
  }

  const update: SettingsUpdate = {};
  if (Object.keys(contact).length > 0) update.contact = contact;
  if (Object.keys(texts).length > 0) update.texts = texts;
  const sends = Object.keys(update).length > 0;
  if (sends) Object.assign(errors, fieldErrors(settingsUpdate, update));

  return { update, errors, changed: sends || Object.keys(errors).length > 0 };
}
