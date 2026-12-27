import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { AppText } from "@/components/app-text";
import { Button } from "@/components/button";
import { EmptyState } from "@/components/empty-state";
import { LoadNotice } from "@/components/load-notice";
import { Notice } from "@/components/notice";
import { OrderList } from "@/components/order-list";
import { Screen } from "@/components/screen";
import { ScreenHeader } from "@/components/screen-header";
import type { ImageResponse } from "@/contracts/admin-v1";
import { GALLERY_MAX } from "@/features/gallery/gallery-limits";
import { GalleryRow } from "@/features/gallery/gallery-row";
import {
  useGalleryList,
  type ReloadGallery,
} from "@/features/gallery/use-gallery-list";
import { AltEditor } from "@/features/photos/alt-editor";
import { PhotoAdder } from "@/features/photos/photo-adder";
import { errorText, fieldErrorText } from "@/i18n/error-text";
import { fill } from "@/i18n/fill";
import { useI18n } from "@/i18n/provider";
import { spacing } from "@/theme/tokens";

export const GALLERY_EDGES = ["top", "left", "right"] as const;
const SLOT = "gallery";

export interface GalleryEditorProps {
  server: ImageResponse[];
  loadError: unknown;
  reload: ReloadGallery;
  reloading: boolean;
}

export function GalleryEditor({
  server,
  loadError,
  reload,
  reloading,
}: GalleryEditorProps) {
  const { t, locale } = useI18n();
  const list = useGalleryList(server, reload);
  const [editing, setEditing] = useState<ImageResponse | null>(null);
  const { images, removed } = list;

  return (
    <Screen
      edges={GALLERY_EDGES}
      footer={
        <>
          {list.stale && (
            <Notice
              tone="danger"
              title={t.gallery.staleTitle}
              text={t.gallery.stale}
            />
          )}
          {list.saveError !== null && (
            <Notice
              tone="danger"
              title={t.gallery.saveFailed}
              text={errorText(t, list.saveError)}
            />
          )}
          {images.length === 0 && (
            <AppText variant="help">{t.gallery.needsOne}</AppText>
          )}
          {list.invalid !== null && (
            <AppText
              variant="help"
              color="danger"
              accessibilityLiveRegion="polite"
            >
              {fieldErrorText(t, list.invalid)}
            </AppText>
          )}
          <Button
            label={t.gallery.save}
            loading={list.saving}
            disabled={!list.changed || images.length === 0}
            onPress={list.submit}
          />
        </>
      }
    >
      <ScreenHeader title={t.gallery.title} />
      <OrderList
        items={images}
        keyOf={(image) => image.id}
        nameOf={(image) => image.alt[locale]}
        disabled={list.saving}
        onChange={list.reorder}
        header={
          <View style={styles.notices}>
            <LoadNotice
              error={loadError}
              hasData
              onRetry={() => void reload()}
              retrying={reloading}
            />
            {list.changed && (
              <Notice
                tone="info"
                title={
                  list.restored
                    ? t.gallery.restoredTitle
                    : t.gallery.unsavedTitle
                }
                action={{ label: t.gallery.discard, onPress: list.discard }}
              />
            )}
            {removed && (
              <Notice
                tone="info"
                title={t.gallery.removedTitle}
                action={{ label: t.gallery.undo, onPress: list.undo }}
              />
            )}
            {images.length === 0 && <EmptyState text={t.gallery.empty} />}
          </View>
        }
        footer={
          <View style={styles.adder}>
            <AppText variant="cardTitle">{t.gallery.add}</AppText>
            {images.length >= GALLERY_MAX && (
              <AppText variant="help">
                {fill(t.photos.full, { max: GALLERY_MAX })}
              </AppText>
            )}
            {/* What is added while saving would be lost with the answer. */}
            {!list.saving && (
              <PhotoAdder
                slot={SLOT}
                selection="multiple"
                excluded={images.map((image) => image.id)}
                remaining={GALLERY_MAX - images.length}
                onAdd={list.add}
              />
            )}
          </View>
        }
        renderItem={(image) => (
          <GalleryRow
            image={image}
            disabled={list.saving}
            onEdit={() => setEditing(image)}
            onRemove={() => list.remove(image)}
          />
        )}
      />
      {editing && (
        <AltEditor
          image={editing}
          onClose={() => setEditing(null)}
          onSaved={(saved) => {
            setEditing(null);
            list.replace(saved);
          }}
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  notices: { gap: spacing.s },
  adder: { gap: spacing.s, paddingVertical: spacing.l },
});
