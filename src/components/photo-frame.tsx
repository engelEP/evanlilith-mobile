import { Image, type ImageProps } from "expo-image";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";

import { colors, durations, radius, type RadiusToken } from "@/theme/tokens";

export const PHOTO_ASPECT_RATIO = 4 / 5;

/** A photo is described, or said to be only decoration. */
export type PhotoDescription =
  { alt: string; decorative?: false } | { decorative: true; alt?: undefined };

export type PhotoFrameProps = PhotoDescription & {
  /** `null` shows the empty ground. */
  source: ImageProps["source"];
  aspectRatio?: number;
  rounded?: RadiusToken;
  /** Width and position. The height follows the aspect ratio. */
  style?: StyleProp<ViewStyle>;
  /** In a list, the id of the item. */
  recyclingKey?: string;
};

export function PhotoFrame({
  source,
  alt,
  aspectRatio = PHOTO_ASPECT_RATIO,
  rounded = "card",
  style,
  recyclingKey,
}: PhotoFrameProps) {
  return (
    <View
      style={[
        styles.frame,
        { aspectRatio, borderRadius: radius[rounded] },
        style,
      ]}
    >
      <Image
        source={source}
        recyclingKey={recyclingKey}
        contentFit="cover"
        transition={durations.fade}
        accessible={alt !== undefined}
        accessibilityRole={alt === undefined ? undefined : "image"}
        accessibilityLabel={alt}
        style={StyleSheet.absoluteFill}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { overflow: "hidden", backgroundColor: colors.mist },
});
