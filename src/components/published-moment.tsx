import * as Haptics from "expo-haptics";
import { useEffect } from "react";
import { StyleSheet, View, type DimensionValue } from "react-native";
import type { ImageProps } from "expo-image";
import Animated, {
  Easing,
  useAnimatedProps,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";
import Svg, { G, Mask, Path } from "react-native-svg";

import {
  ARTWORK,
  ORBIT_BACK_PATH,
  ORBIT_FRONT_CENTER_PATH,
  ORBIT_FRONT_PATH,
  ORBIT_STROKE_WIDTH,
  ORBIT_TRANSFORM,
  OrbitBack,
  OrbitFront,
  OrbitLayer,
} from "@/components/orbit";
import { PhotoFrame } from "@/components/photo-frame";
import { colors, curves, durations } from "@/theme/tokens";

const AnimatedPath = Animated.createAnimatedComponent(Path);

/** Lengths of the two drawn paths, rounded up. */
const BACK_LENGTH = 672;
const FRONT_LENGTH = 704;
/** Wide enough to uncover the whole band. */
const REVEAL_WIDTH = 60;
const REVEAL_ID = "published-orbit-reveal";

/* Times in ms. The last sparkle lands at `durations.published`. */
const BACK_DURATION = 300;
const FRONT_DELAY = 250;
const FRONT_DURATION = 400;
const SPARKLE_DELAY = 550;
const SPARKLE_STAGGER = 60;
const SPARKLE_DURATION =
  durations.published - SPARKLE_DELAY - 2 * SPARKLE_STAGGER;

/** In the order they land, each with the square around it. */
const SPARKLES = [
  {
    d: "M700 90q5 33 38 38q-33 5-38 38q-5-33-38-38q33-5 38-38z",
    box: { x: 662, y: 90, size: 76 },
    color: colors.ink,
  },
  {
    d: "M1185 80q3 19 22 22q-19 3-22 22q-3-19-22-22q19-3 22-22z",
    box: { x: 1163, y: 80, size: 44 },
    color: colors.lavender,
  },
  {
    d: "M1190 440q4 24 28 28q-24 4-28 28q-4-24-28-28q24-4 28-28z",
    box: { x: 1162, y: 440, size: 56 },
    color: colors.ink,
  },
] as const;

const percent = (part: number, whole: number): DimensionValue =>
  `${(part / whole) * 100}%`;

/** 0 to 1 once, after `delay`. */
function useEntrance(delay: number, duration: number, skip: boolean) {
  const progress = useSharedValue(skip ? 1 : 0);
  useEffect(() => {
    const easing = Easing.bezier(...curves.easeOut);
    progress.set(
      skip ? 1 : withDelay(delay, withTiming(1, { duration, easing })),
    );
  }, [delay, duration, skip, progress]);
  return progress;
}

function useDrawnProps(progress: SharedValue<number>, length: number) {
  return useAnimatedProps(() => ({
    strokeDashoffset: length * (1 - progress.get()),
  }));
}

function DrawnOrbitBack() {
  const progress = useEntrance(0, BACK_DURATION, false);
  const animatedProps = useDrawnProps(progress, BACK_LENGTH);
  return (
    <OrbitLayer>
      <AnimatedPath
        animatedProps={animatedProps}
        transform={ORBIT_TRANSFORM}
        d={ORBIT_BACK_PATH}
        strokeDasharray={[BACK_LENGTH, BACK_LENGTH]}
        fill="none"
        stroke={colors.ink}
        strokeWidth={ORBIT_STROKE_WIDTH}
      />
    </OrbitLayer>
  );
}

function DrawnOrbitFront() {
  const progress = useEntrance(FRONT_DELAY, FRONT_DURATION, false);
  const animatedProps = useDrawnProps(progress, FRONT_LENGTH);
  return (
    <OrbitLayer>
      <G transform={ORBIT_TRANSFORM}>
        <Mask
          id={REVEAL_ID}
          maskUnits="userSpaceOnUse"
          x={600}
          y={200}
          width={710}
          height={240}
        >
          <AnimatedPath
            animatedProps={animatedProps}
            d={ORBIT_FRONT_CENTER_PATH}
            strokeDasharray={[FRONT_LENGTH, FRONT_LENGTH]}
            fill="none"
            stroke={colors.white}
            strokeWidth={REVEAL_WIDTH}
          />
        </Mask>
        <Path
          d={ORBIT_FRONT_PATH}
          mask={`url(#${REVEAL_ID})`}
          fill={colors.ink}
          stroke={colors.ink}
          strokeWidth={ORBIT_STROKE_WIDTH}
        />
      </G>
    </OrbitLayer>
  );
}

function Sparkle({
  sparkle,
  delay,
  still,
}: {
  sparkle: (typeof SPARKLES)[number];
  delay: number;
  still: boolean;
}) {
  const { d, box, color } = sparkle;
  const progress = useEntrance(delay, SPARKLE_DURATION, still);
  const style = useAnimatedStyle(() => ({
    opacity: progress.get(),
    transform: [{ scale: 0.4 + 0.6 * progress.get() }],
  }));
  return (
    <Animated.View
      style={[
        styles.sparkle,
        {
          left: percent(box.x - ARTWORK.x, ARTWORK.width),
          top: percent(box.y - ARTWORK.y, ARTWORK.height),
          width: percent(box.size, ARTWORK.width),
        },
        style,
      ]}
    >
      <Svg
        viewBox={`${box.x} ${box.y} ${box.size} ${box.size}`}
        width="100%"
        height="100%"
      >
        <Path d={d} fill={color} />
      </Svg>
    </Animated.View>
  );
}

export interface PublishedMomentProps {
  source: ImageProps["source"];
  /** Describes the published photo. */
  alt: string;
}

/**
 * The orbit draws itself around the photo and the sparkles land, once, when it
 * appears. It takes no touches. With reduced motion it only fades in.
 */
export function PublishedMoment({ source, alt }: PublishedMomentProps) {
  const reduced = useReducedMotion();
  const fade = useEntrance(0, durations.fade, !reduced);
  const fadeStyle = useAnimatedStyle(() => ({ opacity: fade.get() }));

  useEffect(() => {
    // Feedback only: a phone without it loses nothing.
    Haptics.performAndroidHapticsAsync(Haptics.AndroidHaptics.Confirm).catch(
      () => undefined,
    );
  }, []);

  return (
    <View pointerEvents="none">
      <Animated.View style={[styles.stage, fadeStyle]}>
        {reduced ? <OrbitBack /> : <DrawnOrbitBack />}
        <PhotoFrame source={source} alt={alt} style={styles.photo} />
        {reduced ? <OrbitFront /> : <DrawnOrbitFront />}
        {SPARKLES.map((sparkle, index) => (
          <Sparkle
            key={sparkle.d}
            sparkle={sparkle}
            delay={SPARKLE_DELAY + index * SPARKLE_STAGGER}
            still={reduced}
          />
        ))}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  stage: {
    width: "100%",
    aspectRatio: ARTWORK.width / ARTWORK.height,
    alignItems: "center",
    justifyContent: "center",
  },
  photo: { width: "56%" },
  sparkle: { position: "absolute", aspectRatio: 1 },
});
