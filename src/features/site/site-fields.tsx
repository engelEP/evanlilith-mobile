import { oneLine } from "@/lib/one-line";
import type { RefObject } from "react";
import { Controller, type Control } from "react-hook-form";
import type { TextInputProps } from "react-native";

import { LocalizedField } from "@/components/localized-field";
import { TextField, type TextFieldRef } from "@/components/text-field";
import type { FieldCode } from "@/contracts/admin-v1";
import { normalizeContact, type Channel } from "@/features/site/contact";
import {
  type FieldPath,
  type SiteValues,
  type TextKey,
} from "@/features/site/site-form";
import { fieldErrorText } from "@/i18n/error-text";
import { fill } from "@/i18n/fill";
import { useI18n } from "@/i18n/provider";

export type FieldRefs = ReadonlyMap<FieldPath, RefObject<TextFieldRef | null>>;

export interface SiteFieldProps {
  control: Control<SiteValues>;
  errors: Record<string, FieldCode>;
  refs: FieldRefs;
  disabled: boolean;
  onEdit: (path: FieldPath) => void;
}

export function SiteTextField({
  name,
  control,
  errors,
  refs,
  disabled,
  onEdit,
}: SiteFieldProps & { name: TextKey }) {
  const { t } = useI18n();
  const errorOf = (path: FieldPath) => {
    const code = errors[path];
    return code && fieldErrorText(t, code);
  };

  return (
    <Controller
      control={control}
      name={`texts.${name}`}
      render={({ field }) => (
        <LocalizedField
          label={t.site.panels[name]}
          value={field.value}
          multiline={name !== "heroTitle"}
          disabled={disabled}
          refs={{
            es: refs.get(`texts.${name}.es`),
            en: refs.get(`texts.${name}.en`),
          }}
          errors={{
            es: errorOf(`texts.${name}.es`),
            en: errorOf(`texts.${name}.en`),
          }}
          onChange={(next) => {
            const value = {
              es: oneLine(next.es),
              en: oneLine(next.en),
            };
            if (value.es !== field.value.es) onEdit(`texts.${name}.es`);
            if (value.en !== field.value.en) onEdit(`texts.${name}.en`);
            field.onChange(value);
          }}
        />
      )}
    />
  );
}

const keyboards: Record<Channel, TextInputProps["keyboardType"]> = {
  whatsappNumber: "phone-pad",
  email: "email-address",
  instagramUrl: "url",
  facebookUrl: "url",
  tiktokUrl: "url",
};

export function SiteContactField({
  name,
  control,
  errors,
  refs,
  disabled,
  onEdit,
}: SiteFieldProps & { name: Channel }) {
  const { t } = useI18n();
  const path = `contact.${name}` as const;
  const code = errors[path];
  const hint =
    name === "whatsappNumber"
      ? t.site.whatsappHelp
      : name === "email"
        ? undefined
        : t.site.profileHelp;

  /** What the website will get, so that it can be checked. */
  function preview(typed: string): string | undefined {
    const value = normalizeContact(name, typed);
    if (value === undefined) return undefined;
    if (value === null) return t.site.hidden;
    const shown = name === "whatsappNumber" ? `+${value}` : value;
    return fill(t.site.willUse, { value: shown });
  }

  return (
    <Controller
      control={control}
      name={path}
      render={({ field }) => (
        <TextField
          ref={refs.get(path)}
          label={t.site.channels[name]}
          value={field.value}
          onChangeText={(text) => {
            onEdit(path);
            field.onChange(text);
          }}
          help={
            [hint, preview(field.value)].filter(Boolean).join("\n") || undefined
          }
          error={code && fieldErrorText(t, code)}
          disabled={disabled}
          keyboardType={keyboards[name]}
          autoCapitalize="none"
          autoCorrect={false}
        />
      )}
    />
  );
}
