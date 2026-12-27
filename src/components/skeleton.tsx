import { StyleSheet, type DimensionValue } from "react-native";
import Animated, { useReducedMotion } from "react-native-reanimated";

import { useI18n } from "@/i18n/provider";
import { colors, durations, radius, type RadiusToken } from "@/theme/tokens";

export interface SkeletonProps {
  width?: DimensionValue;
  /** Give `height` or `aspectRatio`, after the content it stands for. */
  height?: number;
  aspectRatio?: number;
  rounded?: RadiusToken;
  /** Give it to one skeleton of the screen, so that TalkBack says it once. */
  announce?: boolean;
}

export function Skeleton({
  width = "100%",
  height,
  aspectRatio,
  rounded = "input",
  announce = false,
}: SkeletonProps) {
  const { t } = useI18n();
  const reduced = useReducedMotion();
  return (
    <Animated.View
      accessible={announce}
      accessibilityLabel={announce ? t.common.loading : undefined}
      importantForAccessibility={announce ? "yes" : "no-hide-descendants"}
      style={[
        styles.block,
        { width, height, aspectRatio, borderRadius: radius[rounded] },
        !reduced && pulse,
      ]}
    />
  );
}

// Outside `StyleSheet`, whose types do not know CSS animations.
const pulse = {
  animationName: { from: { opacity: 1 }, to: { opacity: 0.5 } },
  animationDuration: durations.skeletonPulse,
  animationIterationCount: "infinite",
  animationDirection: "alternate",
} as const;

const styles = StyleSheet.create({
  block: { backgroundColor: colors.mist },
});
