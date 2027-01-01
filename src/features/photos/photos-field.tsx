import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { AppText } from "@/components/app-text";
import { SortableRows } from "@/components/sortable-rows";
import type { ImageResponse } from "@/contracts/admin-v1";
import { AltEditor } from "@/features/photos/alt-editor";
import { PhotoAdder } from "@/features/photos/photo-adder";
import { PhotoRow } from "@/features/photos/photo-row";
import { fill } from "@/i18n/fill";
import { useI18n } from "@/i18n/provider";
import { spacing } from "@/theme/tokens";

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

  return (
    <View style={styles.field}>
      <AppText variant="cardTitle">{label}</AppText>
      {help !== undefined && (
        <AppText variant="help" color="mauveGray">
          {help}
        </AppText>
      )}
      {value.length > 0 && (
        <SortableRows
          items={value}
          keyOf={(image) => image.id}
          nameOf={(image) => image.alt[locale]}
          onChange={onChange}
          renderItem={(image) => (
            <PhotoRow
              image={image}
              disabled={false}
              onEdit={() => setEditing(image)}
              onRemove={() =>
                onChange(value.filter((item) => item.id !== image.id))
              }
            />
          )}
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

const styles = StyleSheet.create({ field: { gap: spacing.s } });
