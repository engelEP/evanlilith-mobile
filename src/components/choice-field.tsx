import { Check } from "lucide-react-native";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";

import { AppText } from "@/components/app-text";
import {
  borderWidth,
  colors,
  radius,
  spacing,
  TOUCH_TARGET,
  type ColorToken,
} from "@/theme/tokens";

export interface Choice<Id extends string> {
  id: Id;
  label: string;
  description?: string;
  /** A color to show next to the name, never instead of it. */
  swatch?: ColorToken;
}

export interface ChoiceFieldProps<Id extends string> {
  label: string;
  options: readonly Choice<Id>[];
  value: Id | null;
  onChange: (id: Id) => void;
  /**
   * `wrap` for short options side by side. `row` for a filter: one line that
   * scrolls, with the label only for TalkBack.
   */
  layout?: "wrap" | "column" | "row";
  help?: string;
  error?: string;
  disabled?: boolean;
}

export function ChoiceField<Id extends string>({
  label,
  options,
  value,
  onChange,
  layout = "wrap",
  help,
  error,
  disabled = false,
}: ChoiceFieldProps<Id>) {
  const isRow = layout === "row";
  const choices = (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={label}
      style={styles[layout]}
    >
      {options.map((option) => {
        const checked = option.id === value;
        return (
          <Pressable
            key={option.id}
            accessibilityRole="radio"
            accessibilityLabel={option.label}
            accessibilityHint={option.description}
            accessibilityState={{ checked, disabled }}
            disabled={disabled}
            onPress={() => onChange(option.id)}
            style={[
              styles.option,
              layout === "column" && styles.wide,
              isRow && styles.compact,
              checked && styles.checked,
              error !== undefined && styles.invalid,
              disabled && styles.disabled,
            ]}
          >
            {isRow ? (
              checked && <Check size={18} color={colors.ink} aria-hidden />
            ) : (
              <View style={[styles.dot, checked && styles.dotChecked]} />
            )}
            {option.swatch !== undefined && (
              <View
                style={[
                  styles.swatch,
                  { backgroundColor: colors[option.swatch] },
                ]}
              />
            )}
            <View style={styles.texts}>
              <AppText variant="label">{option.label}</AppText>
              {option.description !== undefined && (
                <AppText variant="help" color={checked ? "ink" : "mauveGray"}>
                  {option.description}
                </AppText>
              )}
            </View>
          </Pressable>
        );
      })}
    </View>
  );

  return (
    <View style={styles.field}>
      {isRow ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {choices}
        </ScrollView>
      ) : (
        <>
          <AppText variant="label">{label}</AppText>
          {choices}
        </>
      )}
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
    </View>
  );
}

const DOT_SIZE = 20;

const styles = StyleSheet.create({
  field: { gap: spacing.s },
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: spacing.s },
  column: { gap: spacing.s },
  option: {
    minHeight: TOUCH_TARGET,
    maxWidth: "100%",
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.s,
    paddingHorizontal: spacing.l,
    paddingVertical: spacing.s,
    borderRadius: radius.full,
    borderWidth: borderWidth.outline,
    borderColor: colors.border,
  },
  row: { flexDirection: "row", gap: spacing.s },
  wide: { borderRadius: radius.input },
  compact: { paddingHorizontal: spacing.m },
  checked: { borderColor: colors.ink, backgroundColor: colors.lavender },
  invalid: { borderColor: colors.danger },
  disabled: { opacity: 0.5 },
  dot: {
    width: DOT_SIZE,
    height: DOT_SIZE,
    borderRadius: radius.full,
    borderWidth: borderWidth.outline,
    borderColor: colors.ink,
    backgroundColor: colors.white,
  },
  dotChecked: { borderWidth: DOT_SIZE / 3 },
  swatch: {
    width: DOT_SIZE,
    height: DOT_SIZE,
    borderRadius: spacing.xs,
    borderWidth: borderWidth.thin,
    borderColor: colors.ink,
  },
  texts: { flexShrink: 1 },
});
