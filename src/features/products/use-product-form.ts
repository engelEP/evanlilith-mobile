import { randomUUID } from "expo-crypto";
import { useEffect, useRef, useState } from "react";
import { useForm, useWatch } from "react-hook-form";

import { NEW_ITEM } from "@/constants/routes";
import type { ProductResponse } from "@/contracts/admin-v1";
import {
  emptyValues,
  productFormSchema,
  toFormValues,
  toPayload,
  type ProductFormValues,
} from "@/features/products/product-form";
import { useFormDraft } from "@/hooks/use-form-draft";
import { isEqual } from "@/lib/changed-fields";
import { draftKeys } from "@/lib/drafts";

/** The texts of a photo are saved on their own: only which photo it is counts. */
const typed = (values: ProductFormValues) => ({
  ...values,
  image: values.image?.id ?? null,
});

/** The form, its draft, and what the server holds to compare with. */
export function useProductForm(
  product: ProductResponse | undefined,
  startsFeatured: boolean,
) {
  const [seen, setSeen] = useState(product);
  const [baseline, setBaseline] = useState<ProductFormValues>(() =>
    product
      ? toFormValues(product)
      : { ...emptyValues, featured: startsFeatured, newId: randomUUID() },
  );
  const applied = useRef(baseline);
  const form = useForm<ProductFormValues>({ defaultValues: baseline });
  const [name, description, price, categoryId, featured, image, newId] =
    useWatch({
      control: form.control,
      name: [
        "name",
        "description",
        "price",
        "categoryId",
        "featured",
        "image",
        "newId",
      ],
    });
  const values: ProductFormValues = {
    name,
    description,
    price,
    categoryId,
    featured,
    image,
    newId,
  };

  // A refetch is followed only while nothing was typed.
  if (product && product !== seen) {
    setSeen(product);
    if (isEqual(typed(values), typed(baseline))) {
      setBaseline(toFormValues(product));
    }
  }

  const key = draftKeys.product(product?.id ?? NEW_ITEM);
  const draft = useFormDraft({ key, schema: productFormSchema, form });

  useEffect(() => {
    if (applied.current === baseline) return;
    applied.current = baseline;
    form.reset(baseline);
  }, [baseline, form]);

  /** Takes what the server saved as the new starting point. */
  function accept(saved: ProductResponse) {
    const next = toFormValues(saved);
    applied.current = next;
    setSeen(saved);
    setBaseline(next);
    form.reset(next);
  }

  function discard() {
    form.reset(baseline);
    draft.clear();
  }

  return {
    form,
    values,
    baseline,
    draft,
    key,
    dirty: !isEqual(toPayload(values), toPayload(baseline)),
    accept,
    discard,
  };
}
