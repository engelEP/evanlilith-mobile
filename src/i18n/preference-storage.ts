import * as SecureStore from "expo-secure-store";

import { LANGUAGE_STORAGE_KEY } from "@/constants/preference";
import { parsePreference, type LanguagePreference } from "@/i18n/language";

/** Synchronous, so that the first render is already in the right language. */
export function readPreference(): LanguagePreference {
  try {
    return parsePreference(SecureStore.getItem(LANGUAGE_STORAGE_KEY));
  } catch {
    return "system";
  }
}

export function writePreference(preference: LanguagePreference): void {
  try {
    SecureStore.setItem(LANGUAGE_STORAGE_KEY, preference);
  } catch {
    // The choice still applies until the app closes; there is nothing to lose.
  }
}
