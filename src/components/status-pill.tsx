import { StyleSheet, View } from "react-native";

import { AppText } from "@/components/app-text";
import { borderWidth, colors, radius, spacing } from "@/theme/tokens";

export type StatusTone = "neutral" | "success" | "outline";

export interface StatusPillProps {
  label: string;
  tone: StatusTone;
}

export function StatusPill({ label, tone }: StatusPillProps) {
  return (
    <View style={[styles.pill, styles[tone]]}>
      <AppText variant="status" color={tone === "success" ? "success" : "ink"}>
        {label}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    alignSelf: "flex-start",
    paddingHorizontal: spacing.m,
    paddingVertical: spacing.xs,
    borderRadius: radius.full,
    borderWidth: borderWidth.thin,
  },
  neutral: { backgroundColor: colors.mist, borderColor: colors.mist },
  success: {
    backgroundColor: colors.successSoft,
    borderColor: colors.successSoft,
  },
  outline: { borderColor: colors.ink },
});
