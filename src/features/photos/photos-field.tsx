import { ChevronLeft, ChevronRight, Pencil, Trash2 } from "lucide-react-native";
import { useState } from "react";
import { AccessibilityInfo, FlatList, StyleSheet, View } from "react-native";

import { AppText } from "@/components/app-text";
import { IconButton } from "@/components/icon-button";
import { move } from "@/components/move";
import { PhotoFrame } from "@/components/photo-frame";
import type { ImageResponse } from "@/contracts/admin-v1";
import { AltEditor } from "@/features/photos/alt-editor";
import { PhotoAdder } from "@/features/photos/photo-adder";
import { fill } from "@/i18n/fill";
import { useI18n } from "@/i18n/provider";
import { spacing, TOUCH_TARGET } from "@/theme/tokens";

export interface PhotosFieldProps {
  label: string;
  /** Tells apart the unfinished photo of each form, such as `category:<id>`. */
  slot: string;
  /** In order. */
  value: readonly ImageResponse[];
  onChange: (images: ImageResponse[]) => void;
  max: number;
  help?: string;
  error?: string;
}

export function PhotosField({
  label,
  slot,
  value,
  onChange,
  max,
  help,
  error,
}: PhotosFieldProps) {
  const { t, locale } = useI18n();
  const [editing, setEditing] = useState<ImageResponse | null>(null);

  function add(images: ImageResponse[]) {
    const fresh = images.filter(
      (image) => !value.some((item) => item.id === image.id),
    );
    onChange([...value, ...fresh].slice(0, max));
  }

  function reorder(image: ImageResponse, from: number, to: number) {
    onChange(move(value, from, to));
    AccessibilityInfo.announceForAccessibility(
      fill(t.common.position, {
        name: image.alt[locale],
        position: to + 1,
        total: value.length,
      }),
    );
  }

  return (
    <View style={styles.field}>
      <AppText variant="cardTitle">{label}</AppText>
      {help !== undefined && (
        <AppText variant="help" color="mauveGray">
          {help}
        </AppText>
      )}
      {value.length > 0 && (
        <FlatList
          horizontal
          data={value}
          keyExtractor={(image) => image.id}
          contentContainerStyle={styles.list}
          renderItem={({ item, index }) => {
            const name = item.alt[locale];
            return (
              <View style={styles.card}>
                <PhotoFrame source={{ uri: item.thumbnailUrl }} alt={name} />
                <AppText variant="help">
                  {fill(t.photos.photoOf, {
                    position: index + 1,
                    total: value.length,
                  })}
                </AppText>
                <View style={styles.actions}>
                  <IconButton
                    icon={ChevronLeft}
                    label={fill(t.photos.moveLeft, { name })}
                    disabled={index === 0}
                    onPress={() => reorder(item, index, index - 1)}
                  />
                  <IconButton
                    icon={ChevronRight}
                    label={fill(t.photos.moveRight, { name })}
                    disabled={index === value.length - 1}
                    onPress={() => reorder(item, index, index + 1)}
                  />
                  <IconButton
                    icon={Pencil}
                    label={fill(t.photos.editAltOf, { name })}
                    onPress={() => setEditing(item)}
                  />
                  <IconButton
                    icon={Trash2}
                    color="danger"
                    label={fill(t.photos.removeOf, { name })}
                    onPress={() =>
                      onChange(value.filter((image) => image.id !== item.id))
                    }
                  />
                </View>
              </View>
            );
          }}
        />
      )}
      {value.length >= max && (
        <AppText variant="help" color="mauveGray">
          {fill(t.photos.full, { max })}
        </AppText>
      )}
      {error !== undefined && (
        <AppText variant="help" color="danger" accessibilityLiveRegion="polite">
          {error}
        </AppText>
      )}
      <PhotoAdder
        slot={slot}
        selection="multiple"
        excluded={value.map((image) => image.id)}
        remaining={max - value.length}
        onAdd={add}
      />
      {editing && (
        <AltEditor
          image={editing}
          onClose={() => setEditing(null)}
          onSaved={(saved) => {
            setEditing(null);
            onChange(
              value.map((image) => (image.id === saved.id ? saved : image)),
            );
          }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: spacing.s },
  list: { gap: spacing.m },
  // Room for two buttons in a row, with two rows.
  card: { width: TOUCH_TARGET * 4, gap: spacing.xs },
  actions: { flexDirection: "row", flexWrap: "wrap" },
});
