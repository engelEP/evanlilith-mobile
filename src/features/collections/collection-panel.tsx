import { Image } from "expo-image";
import { StyleSheet, View } from "react-native";

import { AppText } from "@/components/app-text";
import { NailFrame } from "@/components/nail-frame";
import { NAIL_ASPECT_RATIO } from "@/components/nail-path";
import { PressableScale } from "@/components/pressable-scale";
import type { CategoryResponse } from "@/contracts/admin-v1";
import { THEME_COLORS } from "@/features/collections/theme-colors";
import { useI18n } from "@/i18n/provider";
import { borderWidth, colors, radius, spacing } from "@/theme/tokens";

const NAIL_WIDTH = 56;

export interface CollectionPanelProps {
  category: CategoryResponse;
  /** Lines under the name, such as the number of photos. */
  details?: readonly string[];
  onPress?: () => void;
}

/** A small version of the panel of the collection on the website. */
export function CollectionPanel({
  category,
  details = [],
  onPress,
}: CollectionPanelProps) {
  const { t } = useI18n();
  const [photo] = category.images;
  const ground = colors[THEME_COLORS[category.theme]];
  const style = [
    styles.panel,
    {
      backgroundColor: ground,
      borderColor: category.theme === "OUTLINE" ? colors.ink : ground,
    },
  ];
  const content = (
    <>
      <NailFrame width={NAIL_WIDTH}>
        <Image
          source={photo?.thumbnailUrl ?? null}
          recyclingKey={category.id}
          contentFit="cover"
          accessible={false}
          style={styles.photo}
        />
      </NailFrame>
      <View style={styles.texts}>
        <AppText variant="cardTitle">{category.name.es}</AppText>
        {details.map((line) => (
          <AppText key={line} variant="help">
            {line}
          </AppText>
        ))}
      </View>
    </>
  );

  if (!onPress) return <View style={style}>{content}</View>;
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={[
        category.name.es,
        t.collections.themes[category.theme],
        ...details,
      ].join(", ")}
      onPress={onPress}
      style={style}
    >
      {content}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  panel: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.l,
    padding: spacing.l,
    borderRadius: radius.card,
    borderWidth: borderWidth.outline,
  },
  photo: { width: NAIL_WIDTH, height: NAIL_WIDTH / NAIL_ASPECT_RATIO },
  texts: { flex: 1 },
});
