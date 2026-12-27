import type { ReactNode } from "react";
import { StyleSheet } from "react-native";
import Svg, { Path } from "react-native-svg";

import { colors } from "@/theme/tokens";

/*
 * The orbit of the logo, drawn around (953, 300), as on the website. The back
 * half is a thin line and the front half a tapered band, so something can sit
 * between them.
 */
export const ORBIT_TRANSFORM = "rotate(-14 953 300)";
export const ORBIT_BACK_PATH = "M648 300a305 92 0 0 1 610 0";
export const ORBIT_FRONT_PATH =
  "M648 300a305 92 0 0 0 610 0q-20 74-305 78q-285-4-305-78";
/** Middle of the front band, right to left, to uncover it as it is drawn. */
export const ORBIT_FRONT_CENTER_PATH = "M1258 280v20a305 85 0 0 1-610 0v-20";
export const ORBIT_STROKE_WIDTH = 5;

/** The canvas of the artwork. */
export const ARTWORK = { x: 645, y: 30, width: 616, height: 540 } as const;
export const ARTWORK_VIEW_BOX = `${ARTWORK.x} ${ARTWORK.y} ${ARTWORK.width} ${ARTWORK.height}`;

/** Decorative SVG layer that fills its parent. */
export function OrbitLayer({ children }: { children: ReactNode }) {
  return (
    <Svg
      viewBox={ARTWORK_VIEW_BOX}
      width="100%"
      height="100%"
      style={StyleSheet.absoluteFill}
      pointerEvents="none"
      aria-hidden
    >
      {children}
    </Svg>
  );
}

/** Goes behind what the orbit surrounds. */
export function OrbitBack() {
  return (
    <OrbitLayer>
      <Path
        transform={ORBIT_TRANSFORM}
        d={ORBIT_BACK_PATH}
        fill="none"
        stroke={colors.ink}
        strokeWidth={ORBIT_STROKE_WIDTH}
      />
    </OrbitLayer>
  );
}

/** Goes in front of what the orbit surrounds. */
export function OrbitFront() {
  return (
    <OrbitLayer>
      <Path
        transform={ORBIT_TRANSFORM}
        d={ORBIT_FRONT_PATH}
        fill={colors.ink}
        stroke={colors.ink}
        strokeWidth={ORBIT_STROKE_WIDTH}
      />
    </OrbitLayer>
  );
}
