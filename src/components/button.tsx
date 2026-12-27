import type { LucideIcon } from "lucide-react-native";
import { ActivityIndicator, StyleSheet } from "react-native";

import { AppText } from "@/components/app-text";
import { PressableScale } from "@/components/pressable-scale";
import { useI18n } from "@/i18n/provider";
import {
  borderWidth,
  colors,
  radius,
  spacing,
  TOUCH_TARGET,
  type ColorToken,
} from "@/theme/tokens";

export type ButtonVariant = "primary" | "secondary" | "text" | "destructive";

export interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  /** Only for `destructive`: red ground, for a confirmation. */
  filled?: boolean;
  /** Shows progress and blocks presses. */
  loading?: boolean;
  disabled?: boolean;
  icon?: LucideIcon;
  accessibilityHint?: string;
}

const foreground: Record<ButtonVariant, ColorToken> = {
  primary: "white",
  secondary: "ink",
  text: "violet",
  destructive: "danger",
};

export function Button({
  label,
  onPress,
  variant = "primary",
  filled = false,
  loading = false,
  disabled = false,
  icon: Icon,
  accessibilityHint,
}: ButtonProps) {
  const { t } = useI18n();
  const isFilled = variant === "destructive" && filled;
  const color = isFilled ? "white" : foreground[variant];
  const blocked = disabled || loading;

  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: blocked, busy: loading }}
      accessibilityValue={loading ? { text: t.common.working } : undefined}
      disabled={blocked}
      onPress={onPress}
      style={[
        styles.base,
        styles[variant],
        isFilled && styles.filled,
        disabled && styles.disabled,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={colors[color]} />
      ) : (
        Icon && <Icon size={20} color={colors[color]} aria-hidden />
      )}
      <AppText variant="label" color={color} style={styles.label}>
        {label}
      </AppText>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: TOUCH_TARGET,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.s,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.m,
    borderRadius: radius.full,
  },
  primary: { backgroundColor: colors.ink },
  secondary: { borderWidth: borderWidth.outline, borderColor: colors.ink },
  text: { paddingHorizontal: spacing.m },
  destructive: {},
  filled: { backgroundColor: colors.danger },
  disabled: { opacity: 0.4 },
  label: { flexShrink: 1, textAlign: "center" },
});
