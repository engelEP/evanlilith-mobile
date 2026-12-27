import { useState, type ComponentRef, type Ref } from "react";
import { StyleSheet, TextInput, View, type TextInputProps } from "react-native";

import { AppText } from "@/components/app-text";
import { fill } from "@/i18n/fill";
import { useI18n } from "@/i18n/provider";
import {
  borderWidth,
  colors,
  radius,
  spacing,
  TOUCH_TARGET,
  typeRoles,
} from "@/theme/tokens";

/** Part of `maxLength` from which the counter shows. */
const COUNTER_FROM = 0.8;

type InputProps = Pick<
  TextInputProps,
  | "autoCapitalize"
  | "autoComplete"
  | "autoCorrect"
  | "inputMode"
  | "keyboardType"
  | "onBlur"
  | "onSubmitEditing"
  | "placeholder"
  | "returnKeyType"
  | "secureTextEntry"
  | "submitBehavior"
  | "textContentType"
  | "accessibilityLabel"
>;

/** What a `ref` to a field gives: `focus()`, `blur()`. */
export type TextFieldRef = ComponentRef<typeof TextInput>;

export interface TextFieldProps extends InputProps {
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  help?: string;
  error?: string;
  maxLength?: number;
  multiline?: boolean;
  disabled?: boolean;
  /** To focus the first wrong field. */
  ref?: Ref<TextFieldRef>;
}

export function TextField({
  label,
  help,
  error,
  maxLength,
  multiline = false,
  disabled = false,
  value,
  onBlur,
  accessibilityLabel = label,
  ref,
  ...inputProps
}: TextFieldProps) {
  const { t } = useI18n();
  const [focused, setFocused] = useState(false);
  const showCounter =
    maxLength !== undefined && value.length >= maxLength * COUNTER_FROM;

  return (
    <View style={styles.field}>
      <AppText variant="label">{label}</AppText>
      <TextInput
        {...inputProps}
        ref={ref}
        value={value}
        maxLength={maxLength}
        multiline={multiline}
        editable={!disabled}
        accessibilityLabel={accessibilityLabel}
        accessibilityHint={error ?? help}
        accessibilityState={{ disabled }}
        selectionColor={colors.lavender}
        cursorColor={colors.violet}
        placeholderTextColor={colors.mauveGray}
        onFocus={() => setFocused(true)}
        onBlur={(event) => {
          setFocused(false);
          onBlur?.(event);
        }}
        style={[
          styles.input,
          multiline && styles.multiline,
          focused && styles.focused,
          error !== undefined && styles.invalid,
          disabled && styles.disabled,
        ]}
      />
      {error !== undefined && (
        <AppText variant="help" color="danger" accessibilityLiveRegion="polite">
          {error}
        </AppText>
      )}
      {help !== undefined && (
        <AppText variant="help" color="mauveGray">
          {help}
        </AppText>
      )}
      {showCounter && (
        <AppText
          variant="help"
          color="mauveGray"
          style={styles.counter}
          accessibilityLabel={fill(t.common.counter, {
            length: value.length,
            max: maxLength,
          })}
        >
          {value.length}/{maxLength}
        </AppText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: spacing.xs },
  input: {
    ...typeRoles.body,
    minHeight: TOUCH_TARGET,
    paddingHorizontal: spacing.l,
    paddingVertical: spacing.m,
    borderRadius: radius.input,
    borderWidth: borderWidth.outline,
    borderColor: colors.mist,
    backgroundColor: colors.mist,
    color: colors.ink,
  },
  multiline: { minHeight: TOUCH_TARGET * 2, textAlignVertical: "top" },
  focused: { borderColor: colors.violet },
  invalid: { borderColor: colors.danger },
  disabled: { opacity: 0.5 },
  counter: { alignSelf: "flex-end" },
});
