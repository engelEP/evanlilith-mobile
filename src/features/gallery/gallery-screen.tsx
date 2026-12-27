import { StyleSheet, View } from "react-native";

import { useGallery } from "@/api/gallery";
import { LoadNotice } from "@/components/load-notice";
import { Screen } from "@/components/screen";
import { ScreenHeader } from "@/components/screen-header";
import { Skeleton } from "@/components/skeleton";
import {
  GALLERY_EDGES,
  GalleryEditor,
} from "@/features/gallery/gallery-editor";
import { useI18n } from "@/i18n/provider";
import { spacing } from "@/theme/tokens";

const SKELETON_ROWS = ["a", "b", "c", "d"];

export function GalleryScreen() {
  const { t } = useI18n();
  const gallery = useGallery();

  return gallery.data ? (
    <GalleryEditor
      server={gallery.data}
      loadError={gallery.error}
      reload={gallery.refetch}
      reloading={gallery.isFetching}
    />
  ) : (
    <Screen edges={GALLERY_EDGES}>
      <ScreenHeader title={t.gallery.title} />
      {gallery.isError ? (
        <LoadNotice
          error={gallery.error}
          hasData={false}
          onRetry={() => void gallery.refetch()}
          retrying={gallery.isFetching}
        />
      ) : (
        SKELETON_ROWS.map((row, index) => (
          <View key={row} style={styles.row}>
            <View style={styles.thumb}>
              <Skeleton aspectRatio={4 / 5} announce={index === 0} />
            </View>
            <View style={styles.text}>
              <Skeleton height={spacing.xl} />
            </View>
          </View>
        ))
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: spacing.m },
  thumb: { width: spacing.xxxl + spacing.xl },
  text: { flex: 1 },
});
