import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { AppText } from "@/components/app-text";
import { Button } from "@/components/button";
import { PHOTO_ASPECT_RATIO, PhotoFrame } from "@/components/photo-frame";
import type { ImageResponse } from "@/contracts/admin-v1";
import { AltEditor } from "@/features/photos/alt-editor";
import { PhotoAdder } from "@/features/photos/photo-adder";
import { fill } from "@/i18n/fill";
import { LOCALES } from "@/i18n/language";
import { useI18n } from "@/i18n/provider";
import { colors, radius, spacing } from "@/theme/tokens";

export interface PhotoFieldProps {
  label: string;
  /** Tells apart the unfinished photo of each form, such as `product:<id>`. */
  slot: string;
  value: ImageResponse | null;
  onChange: (image: ImageResponse | null) => void;
  help?: string;
  error?: string;
  /** Whether the photo can be taken out of the form. */
  removable?: boolean;
  disabled?: boolean;
}

export function PhotoField({
  label,
  slot,
  value,
  onChange,
  help,
  error,
  removable = false,
  disabled = false,
}: PhotoFieldProps) {
  const { t, locale } = useI18n();
  const [editing, setEditing] = useState(false);

  return (
    <View style={styles.field}>
      <AppText variant="cardTitle">{label}</AppText>
      {help !== undefined && (
        <AppText variant="help" color="mauveGray">
          {help}
        </AppText>
      )}
      {value ? (
        <>
          <PhotoFrame
            source={{ uri: value.url }}
            alt={value.alt[locale]}
            style={styles.photo}
          />
          {LOCALES.map((language) => (
            <AppText key={language} variant="help">
              {fill(t.photos.altOf, {
                language: t.common.languages[language],
                text: value.alt[language],
              })}
            </AppText>
          ))}
          <Button
            variant="text"
            label={t.photos.editAlt}
            disabled={disabled}
            onPress={() => setEditing(true)}
          />
          {removable && (
            <Button
              variant="destructive"
              label={t.photos.remove}
              disabled={disabled}
              onPress={() => onChange(null)}
            />
          )}
        </>
      ) : (
        <View style={[styles.photo, styles.empty]}>
          <AppText color="mauveGray">{t.photos.empty}</AppText>
        </View>
      )}
      {error !== undefined && (
        <AppText variant="help" color="danger" accessibilityLiveRegion="polite">
          {error}
        </AppText>
      )}
      <PhotoAdder
        slot={slot}
        selection="single"
        disabled={disabled}
        excluded={value ? [value.id] : []}
        onAdd={([image]) => {
          if (image) onChange(image);
        }}
      />
      {editing && value && (
        <AltEditor
          image={value}
          onClose={() => setEditing(false)}
          onSaved={(image) => {
            setEditing(false);
            onChange(image);
          }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: spacing.s },
  photo: { width: "70%", alignSelf: "center" },
  empty: {
    aspectRatio: PHOTO_ASPECT_RATIO,
    alignItems: "center",
    justifyContent: "center",
    padding: spacing.l,
    borderRadius: radius.card,
    backgroundColor: colors.mist,
  },
});
