import { useEffect, useRef } from "react";

import type { ScreenScrollRef } from "@/components/screen";
import type { TextFieldRef } from "@/components/text-field";
import type { FieldPath } from "@/features/products/product-form";

export type Section =
  "photo" | "name" | "description" | "price" | "collection" | "featured";

const SECTION_OF: Record<FieldPath, Section> = {
  image: "photo",
  "image.alt.es": "photo",
  "image.alt.en": "photo",
  "name.es": "name",
  "name.en": "name",
  "description.es": "description",
  "description.en": "description",
  "price.amount": "price",
  "price.currency": "price",
  categoryId: "collection",
  featured: "featured",
};

/**
 * Takes the screen to a field: scrolls to its section and focuses its input.
 * `busy` while the fields cannot take the focus. `first` is where to go on
 * opening, after a publish that was refused.
 */
export function useFieldFocus(busy: boolean, first: FieldPath | null) {
  const scroll = useRef<ScreenScrollRef>(null);
  const offsets = useRef<Partial<Record<Section, number>>>({});
  const nameEs = useRef<TextFieldRef>(null);
  const nameEn = useRef<TextFieldRef>(null);
  const descriptionEs = useRef<TextFieldRef>(null);
  const descriptionEn = useRef<TextFieldRef>(null);
  const amount = useRef<TextFieldRef>(null);
  const wanted = useRef<FieldPath | null>(first);

  function goTo(path: FieldPath) {
    scroll.current?.scrollTo({ y: offsets.current[SECTION_OF[path]] ?? 0 });
    const inputs: Partial<Record<FieldPath, { current: TextFieldRef | null }>> =
      {
        "name.es": nameEs,
        "name.en": nameEn,
        "description.es": descriptionEs,
        "description.en": descriptionEn,
        "price.amount": amount,
      };
    inputs[path]?.current?.focus();
  }

  useEffect(() => {
    const path = wanted.current;
    if (busy || !path) return;
    wanted.current = null;
    goTo(path);
  });

  return {
    scroll,
    inputs: { nameEs, nameEn, descriptionEs, descriptionEn, amount },
    goTo,
    /** Goes there once the fields are enabled. */
    goToLater(path: FieldPath | null) {
      wanted.current = path;
    },
    place(section: Section, y: number) {
      offsets.current[section] = y;
    },
    toTop() {
      scroll.current?.scrollTo({ y: 0 });
    },
  };
}
