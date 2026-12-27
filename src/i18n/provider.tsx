import { useLocales } from "expo-localization";
import { createContext, use, useState, type ReactNode } from "react";

import { formatDate, formatPrice } from "@/i18n/format";
import {
  resolveLocale,
  type LanguagePreference,
  type Locale,
} from "@/i18n/language";
import { messages, type Messages } from "@/i18n/messages";
import { readPreference, writePreference } from "@/i18n/preference-storage";

export interface I18n {
  t: Messages;
  locale: Locale;
  formatPrice: (price: { amount: string; currency: string }) => string;
  formatDate: (date: string | Date) => string;
  preference: LanguagePreference;
  setPreference: (preference: LanguagePreference) => void;
}

const I18nContext = createContext<I18n | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [preference, setStored] = useState(readPreference);
  const [device] = useLocales();
  const locale = resolveLocale(preference, device.languageCode);

  const value: I18n = {
    t: messages[locale],
    locale,
    formatPrice: (price) => formatPrice(price, locale),
    formatDate: (date) => formatDate(date, locale),
    preference,
    setPreference: (next) => {
      setStored(next);
      writePreference(next);
    },
  };

  return <I18nContext value={value}>{children}</I18nContext>;
}

export function useI18n(): I18n {
  const value = use(I18nContext);
  if (!value) throw new Error("useI18n needs I18nProvider");
  return value;
}
