import { Figtree_400Regular } from "@expo-google-fonts/figtree/400Regular";
import { Figtree_600SemiBold } from "@expo-google-fonts/figtree/600SemiBold";
import { Fredoka_500Medium } from "@expo-google-fonts/fredoka/500Medium";
import { useFonts } from "expo-font";

import { fontFamilies } from "@/theme/tokens";

const fontAssets = {
  [fontFamilies.title]: Fredoka_500Medium,
  [fontFamilies.body]: Figtree_400Regular,
  [fontFamilies.strong]: Figtree_600SemiBold,
};

/** True once the fonts are loaded, or cannot be: the app never stays blank. */
export function useAppFonts(): boolean {
  const [loaded, error] = useFonts(fontAssets);
  return loaded || error !== null;
}
