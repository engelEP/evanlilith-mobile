import { oneLine } from "@/lib/one-line";
import {
  siteChanges,
  toFormValues,
  type SitePanelId,
} from "@/features/site/site-form";
import { testSettings } from "@/features/site/test-settings";

const base = toFormValues(testSettings);
const edit = () => toFormValues(testSettings);

it("sends nothing when nothing differs, also after normalising", () => {
  const values = edit();
  values.contact.whatsappNumber = "+505 0000-0000";
  values.contact.instagramUrl = " https://www.instagram.com/test ";
  values.texts.heroTitle.es = "Título de prueba ";
  expect(siteChanges("contact", base, values)).toEqual({
    update: {},
    errors: {},
    changed: false,
  });
});

it("sends only the difference of its panel, each text whole", () => {
  const values = edit();
  values.contact.tiktokUrl = "@test";
  values.texts.heroText.en = "New hero";
  expect(siteChanges("contact", base, values).update).toEqual({
    contact: { tiktokUrl: "https://www.tiktok.com/@test" },
  });
  expect(siteChanges("heroText", base, values).update).toEqual({
    texts: { heroText: { es: "Portada de prueba", en: "New hero" } },
  });
  expect(siteChanges("aboutText", base, values).changed).toBe(false);
});

it("sends null for an emptied channel", () => {
  const values = edit();
  values.contact.email = "";
  expect(siteChanges("contact", base, values).update).toEqual({
    contact: { email: null },
  });
});

it("requires both languages and keeps the limits of the contract", () => {
  const values = edit();
  values.texts.aboutText.en = " ";
  values.texts.heroTitle.es = "a".repeat(500);
  values.contact.instagramUrl = "no es";
  const errorsOf = (panel: SitePanelId) =>
    siteChanges(panel, base, values).errors;
  expect(errorsOf("aboutText")).toEqual({ "texts.aboutText.en": "REQUIRED" });
  expect(errorsOf("heroTitle")).toEqual({ "texts.heroTitle.es": "TOO_LONG" });
  expect(errorsOf("contact")).toEqual({ "contact.instagramUrl": "INVALID" });
});

it("turns line breaks into spaces", () => {
  expect(oneLine("a\nb\r\n\tc")).toBe("a b c");
});
