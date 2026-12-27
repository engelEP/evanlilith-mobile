import type { ReactNode, Ref } from "react";
import type { UseFormReturn } from "react-hook-form";
import { StyleSheet, View, type LayoutChangeEvent } from "react-native";

import { ChoiceField } from "@/components/choice-field";
import { LocalizedField } from "@/components/localized-field";
import { SwitchField } from "@/components/switch-field";
import { TextField, type TextFieldRef } from "@/components/text-field";
import { CURRENCIES, FEATURED_MAX, FIELD_CODES } from "@/contracts/admin-v1";
import { PhotoField } from "@/features/photos/photo-field";
import { CollectionField } from "@/features/products/collection-field";
import {
  DESCRIPTION_LIMIT,
  NAME_LIMIT,
  typedAmount,
  type FieldErrors,
  type FieldPath,
  type ProductFormValues,
} from "@/features/products/product-form";
import type { Section } from "@/features/products/use-field-focus";
import { fieldErrorText } from "@/i18n/error-text";
import { fill } from "@/i18n/fill";
import { useI18n } from "@/i18n/provider";
import { oneLine } from "@/lib/one-line";
import { spacing } from "@/theme/tokens";

interface ProductFieldsProps {
  form: UseFormReturn<ProductFormValues>;
  values: ProductFormValues;
  errors: FieldErrors;
  /** Editing a field clears its error. */
  clearErrors: (...paths: FieldPath[]) => void;
  disabled: boolean;
  /** Tells apart the unfinished photo of this form. */
  slot: string;
  removablePhoto: boolean;
  inputs: Record<
    "nameEs" | "nameEn" | "descriptionEs" | "descriptionEn" | "amount",
    Ref<TextFieldRef>
  >;
  /** Where each section is, to scroll to it. */
  onPlace: (section: Section, y: number) => void;
}

/** A section of the form that reports where it is. */
function Block({
  id,
  onPlace,
  children,
}: {
  id: Section;
  onPlace: (section: Section, y: number) => void;
  children: ReactNode;
}) {
  return (
    <View
      style={styles.group}
      onLayout={(event: LayoutChangeEvent) =>
        onPlace(id, event.nativeEvent.layout.y)
      }
    >
      {children}
    </View>
  );
}

export function ProductFields({
  form,
  values,
  errors,
  clearErrors,
  disabled,
  slot,
  removablePhoto,
  inputs,
  onPlace,
}: ProductFieldsProps) {
  const { t } = useI18n();
  const { nameEs, nameEn, descriptionEs, descriptionEn, amount } = inputs;

  function setText(
    field: "name" | "description",
    value: { es: string; en: string },
  ) {
    const next = { es: oneLine(value.es), en: oneLine(value.en) };
    if (next.es !== values[field].es) clearErrors(`${field}.es`);
    if (next.en !== values[field].en) clearErrors(`${field}.en`);
    form.setValue(field, next);
  }

  const textOf = (path: FieldPath) => {
    const code = errors[path];
    return code && fieldErrorText(t, code);
  };
  const photoError = errors.image
    ? errors.image === FIELD_CODES.required
      ? t.products.photoMissing
      : fieldErrorText(t, errors.image)
    : errors["image.alt.es"] || errors["image.alt.en"]
      ? t.products.photoAltMissing
      : undefined;

  return (
    <>
      <Block id="photo" onPlace={onPlace}>
        <PhotoField
          label={t.products.photo}
          slot={slot}
          value={values.image}
          onChange={(image) => {
            clearErrors("image", "image.alt.es", "image.alt.en");
            form.setValue("image", image);
          }}
          error={photoError}
          removable={removablePhoto}
          disabled={disabled}
        />
      </Block>
      <Block id="name" onPlace={onPlace}>
        <LocalizedField
          label={t.products.name}
          value={values.name}
          onChange={(next) => setText("name", next)}
          errors={{ es: textOf("name.es"), en: textOf("name.en") }}
          maxLength={NAME_LIMIT}
          disabled={disabled}
          refs={{ es: nameEs, en: nameEn }}
        />
      </Block>
      <Block id="description" onPlace={onPlace}>
        <LocalizedField
          label={t.products.description}
          value={values.description}
          onChange={(next) => setText("description", next)}
          errors={{
            es: textOf("description.es"),
            en: textOf("description.en"),
          }}
          maxLength={DESCRIPTION_LIMIT}
          multiline
          disabled={disabled}
          refs={{ es: descriptionEs, en: descriptionEn }}
        />
      </Block>
      <Block id="price" onPlace={onPlace}>
        <TextField
          ref={amount}
          label={t.products.price}
          help={t.products.priceHelp}
          inputMode="decimal"
          value={values.price.amount}
          error={textOf("price.amount")}
          disabled={disabled}
          onChangeText={(text) => {
            clearErrors("price.amount", "price.currency");
            form.setValue("price", {
              ...values.price,
              amount: typedAmount(text),
            });
          }}
        />
        <ChoiceField
          label={t.products.currency}
          options={CURRENCIES.map((id) => ({
            id,
            label: t.products.currencies[id],
          }))}
          value={values.price.currency}
          error={textOf("price.currency")}
          disabled={disabled}
          onChange={(currency) => {
            clearErrors("price.currency");
            form.setValue("price", { ...values.price, currency });
          }}
        />
      </Block>
      <Block id="collection" onPlace={onPlace}>
        <CollectionField
          value={values.categoryId}
          error={textOf("categoryId")}
          disabled={disabled}
          onChange={(id) => {
            clearErrors("categoryId");
            form.setValue("categoryId", id);
          }}
        />
      </Block>
      <Block id="featured" onPlace={onPlace}>
        <SwitchField
          label={t.products.featured}
          help={fill(t.products.featuredHelp, { max: FEATURED_MAX })}
          error={
            errors.featured === FIELD_CODES.limit
              ? fill(t.products.featuredFull, { max: FEATURED_MAX })
              : textOf("featured")
          }
          value={values.featured}
          disabled={disabled}
          onValueChange={(featured) => {
            clearErrors("featured");
            form.setValue("featured", featured);
          }}
        />
      </Block>
    </>
  );
}

const styles = StyleSheet.create({
  group: { gap: spacing.m },
});
