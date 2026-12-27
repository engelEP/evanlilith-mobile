import { useState } from "react";
import {
  Pressable,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import Animated, {
  cubicBezier,
  useReducedMotion,
} from "react-native-reanimated";

import { curves, durations, PRESSED_SCALE } from "@/theme/tokens";

export interface PressableScaleProps extends Omit<PressableProps, "style"> {
  style?: StyleProp<ViewStyle>;
  /** Layout of the box around the pressable, such as `flex`. */
  containerStyle?: StyleProp<ViewStyle>;
}

/** The press of every button: it shrinks a little, unless motion is off. */
export function PressableScale({
  containerStyle,
  onPressIn,
  onPressOut,
  ...props
}: PressableScaleProps) {
  const [pressed, setPressed] = useState(false);
  const reduced = useReducedMotion();
  return (
    <Animated.View
      style={[
        containerStyle,
        {
          transform: [{ scale: pressed && !reduced ? PRESSED_SCALE : 1 }],
          transitionProperty: "transform",
          transitionDuration: durations.press,
          transitionTimingFunction: cubicBezier(...curves.easeOut),
        },
      ]}
    >
      <Pressable
        {...props}
        onPressIn={(event) => {
          setPressed(true);
          onPressIn?.(event);
        }}
        onPressOut={(event) => {
          setPressed(false);
          onPressOut?.(event);
        }}
      />
    </Animated.View>
  );
}
