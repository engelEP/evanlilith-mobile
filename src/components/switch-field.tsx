import { Pressable, StyleSheet, Switch, View } from "react-native";

import { AppText } from "@/components/app-text";
import { colors, spacing, TOUCH_TARGET } from "@/theme/tokens";

export interface SwitchFieldProps {
  label: string;
  value: boolean;
  onValueChange: (value: boolean) => void;
  help?: string;
  error?: string;
  disabled?: boolean;
}

/** The whole row is the switch. */
export function SwitchField({
  label,
  value,
  onValueChange,
  help,
  error,
  disabled = false,
}: SwitchFieldProps) {
  return (
    <Pressable
      accessible
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityHint={error ?? help}
      accessibilityState={{ checked: value, disabled }}
      disabled={disabled}
      onPress={() => onValueChange(!value)}
      style={[styles.row, disabled && styles.disabled]}
    >
      <View style={styles.texts}>
        <AppText variant="label">{label}</AppText>
        {help !== undefined && (
          <AppText variant="help" color="mauveGray">
            {help}
          </AppText>
        )}
        {error !== undefined && (
          <AppText
            variant="help"
            color="danger"
            accessibilityLiveRegion="polite"
          >
            {error}
          </AppText>
        )}
      </View>
      <View
        pointerEvents="none"
        importantForAccessibility="no-hide-descendants"
      >
        <Switch
          value={value}
          disabled={disabled}
          trackColor={{ false: colors.border, true: colors.violet }}
          thumbColor={colors.white}
        />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: TOUCH_TARGET,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.l,
  },
  texts: { flex: 1 },
  disabled: { opacity: 0.5 },
});
