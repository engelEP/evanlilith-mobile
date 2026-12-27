import type { Ref } from "react";
import { StyleSheet, View, type TextInputProps } from "react-native";

import { AppText } from "@/components/app-text";
import { TextField, type TextFieldRef } from "@/components/text-field";
import { LOCALES, type Locale } from "@/i18n/language";
import { useI18n } from "@/i18n/provider";
import { borderWidth, colors, radius, spacing } from "@/theme/tokens";

export type LocalizedText = Record<Locale, string>;

export interface LocalizedFieldProps {
  label: string;
  value: LocalizedText;
  onChange: (value: LocalizedText) => void;
  onBlur?: TextInputProps["onBlur"];
  errors?: Partial<Record<Locale, string>>;
  help?: string;
  maxLength?: number;
  multiline?: boolean;
  disabled?: boolean;
  refs?: Partial<Record<Locale, Ref<TextFieldRef>>>;
}

/** Both languages of a content text, always in sight. */
export function LocalizedField({
  label,
  value,
  onChange,
  errors,
  help,
  refs,
  ...fieldProps
}: LocalizedFieldProps) {
  const { t } = useI18n();
  return (
    <View style={styles.group}>
      <AppText variant="cardTitle">{label}</AppText>
      {help !== undefined && (
        <AppText variant="help" color="mauveGray">
          {help}
        </AppText>
      )}
      {LOCALES.map((locale) => (
        <TextField
          {...fieldProps}
          key={locale}
          ref={refs?.[locale]}
          label={t.common.languages[locale]}
          accessibilityLabel={`${label}, ${t.common.languages[locale]}`}
          value={value[locale]}
          error={errors?.[locale]}
          onChangeText={(text) => onChange({ ...value, [locale]: text })}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  group: {
    gap: spacing.m,
    padding: spacing.l,
    borderRadius: radius.card,
    borderWidth: borderWidth.thin,
    borderColor: colors.border,
  },
});
