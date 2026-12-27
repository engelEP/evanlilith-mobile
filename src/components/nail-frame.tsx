import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import Svg, { Path } from "react-native-svg";

import {
  NAIL_ASPECT_RATIO,
  NAIL_BOTTOM,
  NAIL_TOP,
  nailPath,
} from "@/components/nail-path";
import { borderWidth, colors } from "@/theme/tokens";

export interface NailFrameProps {
  /** The height is 10/7 of it. */
  width: number;
  /** Fills the nail, such as a `PhotoFrame` or an image of the same size. */
  children: ReactNode;
}

/*
 * React Native has no elliptical radii and SVG cannot clip a native view, so
 * the clip is a circle stretched to the ellipse, once for the top and once for
 * the bottom, with the content stretched back inside each.
 */
export function NailFrame({ width, children }: NailFrameProps) {
  const height = width / NAIL_ASPECT_RATIO;
  const corner = width / 2;
  const topHeight = corner / NAIL_TOP;
  const bottomHeight = corner / NAIL_BOTTOM;
  const size = { width, height };

  return (
    <View style={size}>
      <View
        style={[
          styles.clip,
          {
            width,
            height: topHeight,
            borderTopLeftRadius: corner,
            borderTopRightRadius: corner,
            transform: [{ scaleY: height / topHeight }],
          },
        ]}
      >
        <View style={[size, stretch(topHeight / height)]}>
          <View
            style={[
              styles.clip,
              {
                width,
                height: bottomHeight,
                borderBottomLeftRadius: corner,
                borderBottomRightRadius: corner,
                transform: [{ scaleY: height / bottomHeight }],
              },
            ]}
          >
            <View style={[size, styles.ground, stretch(bottomHeight / height)]}>
              {children}
            </View>
          </View>
        </View>
      </View>
      <Svg
        {...size}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
        aria-hidden
      >
        <Path
          d={nailPath(width, height, borderWidth.nail / 2)}
          fill="none"
          stroke={colors.ink}
          strokeWidth={borderWidth.nail}
        />
      </Svg>
    </View>
  );
}

const stretch = (scaleY: number) => ({
  transform: [{ scaleY }],
  transformOrigin: "top",
});

const styles = StyleSheet.create({
  clip: { overflow: "hidden", transformOrigin: "top" },
  ground: { backgroundColor: colors.mist },
});
