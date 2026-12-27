import { z } from "zod";

import {
  categoryCreate,
  imageResponse,
  PANEL_THEMES,
  type CategoryCreate,
  type CategoryResponse,
  type CategoryUpdate,
  type FieldCode,
} from "@/contracts/admin-v1";
import { changedFields } from "@/lib/changed-fields";
import { fieldErrors } from "@/lib/field-errors";

const text = z.object({ es: z.string(), en: z.string() });

/** What the form holds, maybe incomplete. Also what a draft keeps. */
export const collectionFormSchema = z.object({
  name: text,
  description: text,
  theme: z.enum(PANEL_THEMES).nullable(),
  images: z.array(imageResponse),
  /** The `id` that a new one will have. Saving again repeats it. */
  newId: z.guid().nullable(),
});

export type CollectionFormValues = z.infer<typeof collectionFormSchema>;

/** In the order they appear on screen. */
export const FIELD_PATHS = [
  "name.es",
  "name.en",
  "description.es",
  "description.en",
  "theme",
  "imageIds",
] as const;

export type FieldPath = (typeof FIELD_PATHS)[number];
export type FormErrors = Partial<Record<FieldPath, FieldCode>>;

export function toFormValues(
  category: CategoryResponse | null,
): CollectionFormValues {
  return {
    name: category ? category.name : { es: "", en: "" },
    description: category ? category.description : { es: "", en: "" },
    theme: category?.theme ?? null,
    images: category?.images ?? [],
    newId: null,
  };
}

function toPayload({ name, description, theme, images }: CollectionFormValues) {
  return {
    name,
    description,
    theme,
    imageIds: images.map((image) => image.id),
  };
}

/** By the paths of the form; `imageIds.0` belongs to `imageIds`. */
export function toFormErrors(fields: Record<string, FieldCode>): FormErrors {
  const errors: FormErrors = {};
  for (const [path, code] of Object.entries(fields)) {
    const known = FIELD_PATHS.find(
      (field) => path === field || path.startsWith(`${field}.`),
    );
    if (known) errors[known] = code;
  }
  return errors;
}

type Validation =
  { data: CategoryCreate; errors?: never } | { errors: FormErrors };

export function validateCollection(values: CollectionFormValues): Validation {
  const payload = toPayload(values);
  const result = categoryCreate.safeParse(payload);
  if (result.success) return { data: result.data };
  return { errors: toFormErrors(fieldErrors(categoryCreate, payload)) };
}

/** Only what differs from the loaded values, or `null` for no request. */
export function collectionChanges(
  initial: CollectionFormValues,
  data: CategoryCreate,
): CategoryUpdate | null {
  const loaded = toPayload(initial);
  const before = categoryCreate.safeParse(loaded).data ?? loaded;
  const changes: CategoryUpdate = changedFields<CategoryCreate>(
    { ...data, ...before, theme: before.theme ?? data.theme },
    data,
  );
  return Object.keys(changes).length > 0 ? changes : null;
}
