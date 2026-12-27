import type { Locale } from "@/i18n/language";

interface PriceText {
  amount: string;
  currency: string;
}

/** Only to show it. An unknown currency is written as it came. */
export function formatPrice(
  { amount, currency }: PriceText,
  locale: Locale,
): string {
  const value = Number(amount);
  if (Number.isFinite(value)) {
    try {
      return new Intl.NumberFormat(locale, {
        style: "currency",
        currency,
      }).format(value);
    } catch {
      // `Intl` rejects a currency code that is not well formed.
    }
  }
  return `${currency} ${amount}`;
}

/** Empty for a date that cannot be read. */
export function formatDate(date: string | Date, locale: Locale): string {
  const value = new Date(date);
  if (Number.isNaN(value.getTime())) return "";
  return new Intl.DateTimeFormat(locale, { dateStyle: "medium" }).format(value);
}
