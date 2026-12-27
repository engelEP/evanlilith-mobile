import { Image } from "expo-image";
import { StyleSheet, View } from "react-native";
import Svg, { Path } from "react-native-svg";

import {
  ORBIT_BACK_PATH,
  ORBIT_FRONT_PATH,
  ORBIT_STROKE_WIDTH,
  ORBIT_TRANSFORM,
} from "@/components/orbit";
import { useI18n } from "@/i18n/provider";
import { colors, radius, spacing } from "@/theme/tokens";

/** The part of the artwork that the tilted orbit takes. */
const ORBIT_VIEW_BOX = "645 170 616 260";
const STAGE_RATIO = 616 / 260;
const LOGO_RATIO = 1050 / 373;
const logo: number = require("@/assets/images/logo.png");

/** The logo on a white card, with the orbit of the brand behind it. */
export function SignInLogo() {
  const { t } = useI18n();
  return (
    <View style={styles.stage}>
      <Svg
        viewBox={ORBIT_VIEW_BOX}
        width="100%"
        height="100%"
        style={StyleSheet.absoluteFill}
        aria-hidden
      >
        <Path
          transform={ORBIT_TRANSFORM}
          d={ORBIT_BACK_PATH}
          fill="none"
          stroke={colors.ink}
          strokeWidth={ORBIT_STROKE_WIDTH}
        />
        <Path
          transform={ORBIT_TRANSFORM}
          d={ORBIT_FRONT_PATH}
          fill={colors.ink}
          stroke={colors.ink}
          strokeWidth={ORBIT_STROKE_WIDTH}
        />
      </Svg>
      <View style={styles.card}>
        <Image
          source={logo}
          alt={t.session.logo}
          accessible
          accessibilityRole="image"
          contentFit="contain"
          style={styles.logo}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  stage: {
    width: "100%",
    aspectRatio: STAGE_RATIO,
    alignItems: "center",
    justifyContent: "center",
  },
  card: {
    width: "68%",
    padding: spacing.m,
    borderRadius: radius.card,
    backgroundColor: colors.white,
  },
  logo: { width: "100%", aspectRatio: LOGO_RATIO },
});
