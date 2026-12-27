import { Pencil, Trash2 } from "lucide-react-native";
import { StyleSheet, View } from "react-native";

import { AppText } from "@/components/app-text";
import { IconButton } from "@/components/icon-button";
import { PhotoFrame } from "@/components/photo-frame";
import type { ImageResponse } from "@/contracts/admin-v1";
import { fill } from "@/i18n/fill";
import { useI18n } from "@/i18n/provider";
import { spacing } from "@/theme/tokens";

const THUMB_WIDTH = 72;

export interface GalleryRowProps {
  image: ImageResponse;
  onEdit: () => void;
  onRemove: () => void;
  disabled: boolean;
}

export function GalleryRow({
  image,
  onEdit,
  onRemove,
  disabled,
}: GalleryRowProps) {
  const { t, locale } = useI18n();
  const name = image.alt[locale];
  return (
    <View style={styles.row}>
      <PhotoFrame
        source={{ uri: image.thumbnailUrl }}
        recyclingKey={image.id}
        rounded="input"
        decorative
        style={styles.thumb}
      />
      <View style={styles.text}>
        <AppText>{name}</AppText>
        <View style={styles.actions}>
          <IconButton
            icon={Pencil}
            label={fill(t.photos.editAltOf, { name })}
            onPress={onEdit}
          />
          <IconButton
            icon={Trash2}
            color="danger"
            label={fill(t.photos.removeOf, { name })}
            disabled={disabled}
            onPress={onRemove}
          />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: spacing.m },
  thumb: { width: THUMB_WIDTH },
  text: { flex: 1 },
  actions: { flexDirection: "row" },
});
