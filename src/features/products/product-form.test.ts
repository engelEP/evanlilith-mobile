import { productCreate, productUpdate } from "@/contracts/admin-v1";
import {
  DESCRIPTION_LIMIT,
  emptyValues,
  missingToPublish,
  NAME_LIMIT,
  NESTED_FIELDS,
  toFieldErrors,
  toFormValues,
  toPayload,
  typedAmount,
  type ProductFormValues,
} from "@/features/products/product-form";
import { websiteUrl } from "@/lib/website-url";
import { changedFields } from "@/lib/changed-fields";
import { fieldErrors } from "@/lib/field-errors";
import { testImage, testProduct } from "@/test-support/fixtures";

const CATEGORY = "22222222-2222-4222-8222-222222222222";

const values = (change: Partial<ProductFormValues>): ProductFormValues => ({
  ...emptyValues,
  name: { es: "Prueba", en: "" },
  categoryId: CATEGORY,
  ...change,
});

it("maps a product to the form and back", () => {
  const product = testProduct("a", {
    price: { amount: "12.50", currency: "USD" },
    featured: true,
    image: testImage,
  });
  const form = toFormValues(product);
  expect(form.price).toEqual({ amount: "12.50", currency: "USD" });
  expect(toPayload(form)).toEqual({
    name: product.name,
    description: product.description,
    price: product.price,
    categoryId: product.categoryId,
    featured: true,
    imageId: testImage.id,
  });
  expect(toFormValues(testProduct("b")).price).toEqual({
    amount: "",
    currency: null,
  });
});

it("creates with what there is, trimmed", () => {
  const payload = productCreate.parse(
    toPayload(values({ name: { es: "  Prueba ", en: "" } })),
  );
  expect(payload).toEqual({
    name: { es: "Prueba", en: "" },
    description: { es: "", en: "" },
    price: null,
    categoryId: CATEGORY,
    featured: true,
    imageId: null,
  });
  expect(
    toFieldErrors(fieldErrors(productCreate, toPayload(emptyValues))),
  ).toEqual({ "name.es": "REQUIRED", categoryId: "REQUIRED" });
});

describe("price", () => {
  const priceOf = (amount: string, currency: "USD" | null) =>
    toPayload(values({ price: { amount, currency } })).price;

  it("takes a comma and stays text", () => {
    expect(typedAmount("12,5")).toBe("12.5");
    expect(priceOf("12,50", "USD")).toEqual({
      amount: "12.50",
      currency: "USD",
    });
  });

  it("is null without an amount, with or without currency", () => {
    expect(priceOf("", null)).toBeNull();
    expect(priceOf("  ", "USD")).toBeNull();
  });

  it("needs a currency with an amount", () => {
    const payload = toPayload(
      values({ price: { amount: "5", currency: null } }),
    );
    expect(toFieldErrors(fieldErrors(productCreate, payload))).toEqual({
      "price.currency": "REQUIRED",
    });
  });

  it("refuses what is not a price", () => {
    const payload = toPayload(
      values({ price: { amount: "1.234", currency: "USD" } }),
    );
    expect(toFieldErrors(fieldErrors(productCreate, payload))).toEqual({
      "price.amount": "INVALID",
    });
  });
});

it("sends only the difference, and one language of a text", () => {
  const before = toFormValues(testProduct("a"));
  const after = { ...before, name: { es: "Prueba", en: "New" } };
  const changes = changedFields(
    toPayload(before),
    toPayload(after),
    NESTED_FIELDS,
  );
  expect(productUpdate.parse(changes)).toEqual({ name: { en: "New" } });
});

it("lists what publishing needs, as the API does", () => {
  expect(missingToPublish(emptyValues)).toEqual({
    "name.es": "REQUIRED",
    "name.en": "REQUIRED",
    "description.es": "REQUIRED",
    "description.en": "REQUIRED",
    image: "REQUIRED",
  });
  expect(
    missingToPublish(
      values({
        name: { es: "a", en: " " },
        description: { es: "a", en: "a" },
        image: { ...testImage, alt: { es: "", en: "" } },
      }),
    ),
  ).toEqual({
    "name.en": "REQUIRED",
    "image.alt.es": "REQUIRED",
    "image.alt.en": "REQUIRED",
  });
});

it("takes the paths of the API to the fields of the form", () => {
  expect(toFieldErrors({ imageId: "UNKNOWN", slug: "INVALID" })).toEqual({
    image: "UNKNOWN",
  });
});

it("takes the limits from the contract", () => {
  expect([NAME_LIMIT, DESCRIPTION_LIMIT]).toEqual([80, 300]);
});

it("finds the website from the address of the API", () => {
  expect(websiteUrl("https://site.test/api/admin/v1")).toBe(
    "https://site.test",
  );
});
