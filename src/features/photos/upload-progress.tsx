import { StyleSheet, View } from "react-native";

import { AppText } from "@/components/app-text";
import { colors, radius, spacing } from "@/theme/tokens";

export interface UploadProgressProps {
  label: string;
  /** From 0 to 1. */
  fraction: number;
}

export function UploadProgress({ label, fraction }: UploadProgressProps) {
  const percent = Math.round(fraction * 100);
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityValue={{ min: 0, max: 100, now: percent }}
      style={styles.progress}
    >
      <AppText variant="help">
        {label} {percent}%
      </AppText>
      <View style={styles.track}>
        <View
          style={[styles.bar, { transform: [{ scaleX: fraction }] }]}
          testID="upload-progress-bar"
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  progress: { gap: spacing.xs },
  track: {
    height: spacing.s,
    overflow: "hidden",
    borderRadius: radius.full,
    backgroundColor: colors.mist,
  },
  bar: { flex: 1, backgroundColor: colors.violet, transformOrigin: "left" },
});
