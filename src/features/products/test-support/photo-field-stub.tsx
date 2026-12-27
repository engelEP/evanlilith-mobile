import { Pressable, Text } from "react-native";

import type { PhotoFieldProps } from "@/features/photos/photo-field";
import { testImage } from "@/test-support/fixtures";

/** The real field opens the camera and uploads: another feature tests it. */
export function PhotoField({ onChange, error }: PhotoFieldProps) {
  return (
    <Pressable accessibilityRole="button" onPress={() => onChange(testImage)}>
      <Text>Poner foto de prueba</Text>
      {error !== undefined && <Text>{error}</Text>}
    </Pressable>
  );
}
