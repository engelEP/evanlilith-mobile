import { ApiError, CLIENT_ERROR_CODES } from "@/api/errors";
import { ERROR_CODES, FIELD_CODES } from "@/contracts/admin-v1";
import { errorText, fieldErrorText } from "@/i18n/error-text";
import { fill } from "@/i18n/fill";
import { formatDate, formatPrice } from "@/i18n/format";
import { LOCALES, parsePreference, resolveLocale } from "@/i18n/language";
import { messages } from "@/i18n/messages";

const appCodes = [
  ...Object.values(ERROR_CODES),
  ...Object.values(CLIENT_ERROR_CODES),
];

describe.each(LOCALES)("error texts in %s", (locale) => {
  const t = messages[locale];

  it.each(appCodes)("has one for %s", (code) => {
    expect(errorText(t, new ApiError(code))).toMatch(/\S/);
  });

  it.each(Object.values(FIELD_CODES))("has one for the field %s", (code) => {
    expect(fieldErrorText(t, code)).toMatch(/\S/);
  });

  it("explains anything else as unexpected", () => {
    expect(errorText(t, new Error("server text"))).toBe(
      t.errors.codes.UNEXPECTED,
    );
  });
});

describe("language choice", () => {
  it("follows an English phone and is Spanish otherwise", () => {
    expect(resolveLocale("system", "en")).toBe("en");
    expect(resolveLocale("system", "es")).toBe("es");
    expect(resolveLocale("system", "fr")).toBe("es");
    expect(resolveLocale("system", null)).toBe("es");
  });

  it("keeps a chosen language whatever the phone says", () => {
    expect(resolveLocale("es", "en")).toBe("es");
    expect(resolveLocale("en", "es")).toBe("en");
  });

  it("reads anything unknown from storage as system", () => {
    expect(parsePreference("en")).toBe("en");
    expect(parsePreference("fr")).toBe("system");
    expect(parsePreference(null)).toBe("system");
  });
});

describe("fill", () => {
  it("replaces placeholders and leaves the unknown ones", () => {
    expect(fill("{a} and {a}, {b} {c}", { a: 1, b: "two" })).toBe(
      "1 and 1, two {c}",
    );
  });
});

describe("formatPrice", () => {
  it("formats in the language of the interface", () => {
    expect(formatPrice({ amount: "1234.5", currency: "USD" }, "en")).toBe(
      "$1,234.50",
    );
    expect(formatPrice({ amount: "12.50", currency: "USD" }, "es")).toContain(
      "12,50",
    );
  });

  it("writes what Intl cannot format as it came", () => {
    expect(formatPrice({ amount: "12.50", currency: "??" }, "es")).toBe(
      "?? 12.50",
    );
    expect(formatPrice({ amount: "x", currency: "USD" }, "es")).toBe("USD x");
  });

  it("tolerates a currency it does not know", () => {
    expect(formatPrice({ amount: "3", currency: "XYZ" }, "en")).toContain("3");
  });
});

describe("formatDate", () => {
  it("is empty for a date that cannot be read", () => {
    expect(formatDate("nope", "es")).toBe("");
    expect(formatDate("2026-03-05T12:00:00Z", "en")).toContain("2026");
  });
});
