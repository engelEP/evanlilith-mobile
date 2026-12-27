import { z } from "zod";

import {
  CURRENCIES,
  FIELD_CODES,
  imageResponse,
  productCreate,
  type FieldCode,
  type ProductResponse,
} from "@/contracts/admin-v1";

const localizedText = z.object({ es: z.string(), en: z.string() });

export const productFormSchema = z.object({
  name: localizedText,
  description: localizedText,
  price: z.object({
    amount: z.string(),
    currency: z.enum(CURRENCIES).nullable(),
  }),
  categoryId: z.string().nullable(),
  featured: z.boolean(),
  image: imageResponse.nullable(),
  /** The `id` that a new product will have. Saving again repeats it. */
  newId: z.guid().nullable(),
});

export type ProductFormValues = z.infer<typeof productFormSchema>;

export const emptyValues: ProductFormValues = {
  name: { es: "", en: "" },
  description: { es: "", en: "" },
  price: { amount: "", currency: null },
  categoryId: null,
  // As the website does: only featured products are shown.
  featured: true,
  image: null,
  newId: null,
};

export const NAME_LIMIT =
  productCreate.shape.name.shape.es.maxLength ?? undefined;
export const DESCRIPTION_LIMIT =
  productCreate.shape.description.unwrap().shape.es.unwrap().maxLength ??
  undefined;

export function toFormValues(product: ProductResponse): ProductFormValues {
  const { price } = product;
  return {
    name: { ...product.name },
    description: { ...product.description },
    price: {
      amount: price?.amount ?? "",
      currency: CURRENCIES.find((item) => item === price?.currency) ?? null,
    },
    categoryId: product.categoryId,
    featured: product.featured,
    image: product.image,
    newId: null,
  };
}

/** A comma is how many keyboards write the decimal separator. */
export const typedAmount = (text: string): string => text.replace(/,/g, ".");

const trimmed = ({ es, en }: { es: string; en: string }) => ({
  es: es.trim(),
  en: en.trim(),
});

/** The amount stays text. Without one there is no price. */
function toPrice({ amount, currency }: ProductFormValues["price"]) {
  const text = typedAmount(amount.trim());
  return text === "" ? null : { amount: text, currency: currency ?? "" };
}

/**
 * The fields as the API names them, not validated yet: `productCreate` takes it
 * whole, and `productUpdate` takes the difference between two of them.
 */
export function toPayload(values: ProductFormValues) {
  return {
    name: trimmed(values.name),
    description: trimmed(values.description),
    price: toPrice(values.price),
    categoryId: values.categoryId ?? "",
    featured: values.featured,
    imageId: values.image?.id ?? null,
  };
}

export const NESTED_FIELDS = ["name", "description"] as const;

/** The same paths and codes as the publish rule of the API. */
export function missingToPublish(
  values: ProductFormValues,
): Record<string, FieldCode> {
  const { name, description, image } = values;
  const texts: Record<string, string> = {
    "name.es": name.es,
    "name.en": name.en,
    "description.es": description.es,
    "description.en": description.en,
    ...(image
      ? { "image.alt.es": image.alt.es, "image.alt.en": image.alt.en }
      : { image: "" }),
  };

  return Object.fromEntries(
    Object.entries(texts)
      .filter(([, text]) => text.trim() === "")
      .map(([field]) => [field, FIELD_CODES.required]),
  );
}

/** In the order of the screen. */
export const FIELD_PATHS = [
  "image",
  "image.alt.es",
  "image.alt.en",
  "name.es",
  "name.en",
  "description.es",
  "description.en",
  "price.amount",
  "price.currency",
  "categoryId",
  "featured",
] as const;

export type FieldPath = (typeof FIELD_PATHS)[number];

export type FieldErrors = Partial<Record<FieldPath, FieldCode>>;

const ALIASES: Record<string, FieldPath> = {
  imageId: "image",
  price: "price.amount",
  name: "name.es",
  description: "description.es",
};

/** Paths of the API or of a schema, as paths of the form. */
export function toFieldErrors(fields: Record<string, FieldCode>): FieldErrors {
  const errors: FieldErrors = {};
  for (const [path, code] of Object.entries(fields)) {
    const known = FIELD_PATHS.find((item) => item === (ALIASES[path] ?? path));
    if (known) errors[known] = code;
  }
  return errors;
}
