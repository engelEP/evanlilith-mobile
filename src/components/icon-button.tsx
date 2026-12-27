import type { LucideIcon } from "lucide-react-native";
import { StyleSheet } from "react-native";

import { PressableScale } from "@/components/pressable-scale";
import { colors, radius, TOUCH_TARGET, type ColorToken } from "@/theme/tokens";

export interface IconButtonProps {
  icon: LucideIcon;
  /** The accessible name: the icon says nothing to TalkBack. */
  label: string;
  onPress: () => void;
  disabled?: boolean;
  selected?: boolean;
  color?: ColorToken;
}

export function IconButton({
  icon: Icon,
  label,
  onPress,
  disabled = false,
  selected,
  color = "ink",
}: IconButtonProps) {
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled, selected }}
      disabled={disabled}
      onPress={onPress}
      style={[
        styles.base,
        selected && styles.selected,
        disabled && styles.disabled,
      ]}
    >
      <Icon size={24} color={colors[color]} aria-hidden />
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  base: {
    minWidth: TOUCH_TARGET,
    minHeight: TOUCH_TARGET,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.full,
  },
  selected: { backgroundColor: colors.lavender },
  disabled: { opacity: 0.3 },
});
