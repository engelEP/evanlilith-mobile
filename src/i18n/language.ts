import { z } from "zod";

export const LOCALES = ["es", "en"] as const;
export type Locale = (typeof LOCALES)[number];

export const LANGUAGE_PREFERENCES = ["system", ...LOCALES] as const;
export type LanguagePreference = (typeof LANGUAGE_PREFERENCES)[number];

const preferenceSchema = z.enum(LANGUAGE_PREFERENCES).catch("system");

/** Whatever was stored, as a preference. */
export function parsePreference(stored: unknown): LanguagePreference {
  return preferenceSchema.parse(stored);
}

/** English only if chosen, or if the phone is in English. */
export function resolveLocale(
  preference: LanguagePreference,
  deviceLanguage: string | null | undefined,
): Locale {
  if (preference !== "system") return preference;
  return deviceLanguage === "en" ? "en" : "es";
}
