import { productCreate, settingsUpdate } from "@/contracts/admin-v1";
import { fieldErrors } from "@/lib/field-errors";

const categoryId = "0b8f3c1e-6f0a-4c53-9a75-0d2f6b1f7a11";

test("an accepted input has no errors", () => {
  expect(
    fieldErrors(productCreate, { name: { es: "Prueba" }, categoryId }),
  ).toEqual({});
});

test("names the wrong fields by path, with the codes of the API", () => {
  expect(
    fieldErrors(productCreate, {
      name: { es: " ", en: "x".repeat(81) },
      price: { amount: "12,5", currency: "USD" },
    }),
  ).toEqual({
    "name.es": "REQUIRED",
    "name.en": "TOO_LONG",
    categoryId: "REQUIRED",
    "price.amount": "INVALID",
  });
});

test("a wrong contact channel is invalid, not missing", () => {
  expect(
    fieldErrors(settingsUpdate, { contact: { whatsappNumber: "12" } }),
  ).toEqual({ "contact.whatsappNumber": "INVALID" });
});
