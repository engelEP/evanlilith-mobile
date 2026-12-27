import { Check } from "lucide-react-native";
import { useState } from "react";
import { FlatList, Pressable, StyleSheet, View } from "react-native";

import { useImagePages } from "@/api/images";
import { Button } from "@/components/button";
import { EmptyState } from "@/components/empty-state";
import { LoadNotice } from "@/components/load-notice";
import { PhotoFrame } from "@/components/photo-frame";
import { NextPage } from "@/components/next-page";
import { Skeleton } from "@/components/skeleton";
import type { ImageResponse } from "@/contracts/admin-v1";
import { ModalScreen } from "@/features/photos/modal-screen";
import { fill } from "@/i18n/fill";
import { useI18n } from "@/i18n/provider";
import { borderWidth, colors, radius, spacing } from "@/theme/tokens";

const COLUMNS = 3;
const SKELETONS = Array.from({ length: COLUMNS * 3 }, (_, i) => `s${i}`);

export interface PhotoLibraryProps {
  selection: "single" | "multiple";
  /** Ids that the form already has, which are not offered. */
  excluded?: readonly string[];
  /** How many can still be added. */
  max?: number;
  onConfirm: (images: ImageResponse[]) => void;
  onClose: () => void;
}

/** The uploaded photos, to choose from, on a full screen. */
export function PhotoLibrary({
  selection,
  excluded = [],
  max = Number.POSITIVE_INFINITY,
  onConfirm,
  onClose,
}: PhotoLibraryProps) {
  const { t, locale } = useI18n();
  const images = useImagePages();
  const [chosen, setChosen] = useState<readonly string[]>([]);
  const offered = images.data?.filter((image) => !excluded.includes(image.id));
  // In the order they were chosen.
  const picked = chosen.flatMap(
    (id) => offered?.find((image) => image.id === id) ?? [],
  );
  const full = selection === "multiple" && picked.length >= max;

  function toggle(id: string) {
    setChosen((current) => {
      if (current.includes(id)) return current.filter((item) => item !== id);
      if (selection === "single") return [id];
      return current.length >= max ? current : [...current, id];
    });
  }

  return (
    <ModalScreen
      title={t.photos.libraryTitle}
      onClose={onClose}
      footer={
        <Button
          label={
            selection === "single"
              ? t.photos.libraryUse
              : fill(t.photos.libraryAdd, { count: picked.length })
          }
          disabled={picked.length === 0}
          onPress={() => onConfirm(picked)}
        />
      }
    >
      <LoadNotice
        error={images.error}
        hasData={images.data !== undefined}
        onRetry={() => void images.refetch()}
        retrying={images.isFetching}
      />
      {images.isPending ? (
        <View style={styles.skeletons}>
          {SKELETONS.map((key, index) => (
            <View key={key} style={styles.skeleton}>
              <Skeleton aspectRatio={4 / 5} announce={index === 0} />
            </View>
          ))}
        </View>
      ) : (
        offered && (
          <FlatList
            data={offered}
            numColumns={COLUMNS}
            keyExtractor={(image) => image.id}
            columnWrapperStyle={styles.row}
            contentContainerStyle={styles.grid}
            extraData={chosen}
            onEndReached={() => {
              if (images.hasNextPage && !images.isFetchingNextPage) {
                void images.fetchNextPage();
              }
            }}
            ListFooterComponent={
              <NextPage
                loading={images.isFetchingNextPage}
                failed={images.isFetchNextPageError}
                onRetry={() => void images.fetchNextPage()}
              />
            }
            ListEmptyComponent={<EmptyState text={t.photos.libraryEmpty} />}
            renderItem={({ item }) => {
              const selected = chosen.includes(item.id);
              const disabled = full && !selected;
              return (
                <Pressable
                  accessibilityRole={
                    selection === "single" ? "radio" : "checkbox"
                  }
                  accessibilityLabel={item.alt[locale]}
                  accessibilityState={{ checked: selected, disabled }}
                  disabled={disabled}
                  onPress={() => toggle(item.id)}
                  style={[
                    styles.cell,
                    selected && styles.selected,
                    disabled && styles.disabled,
                  ]}
                >
                  <PhotoFrame
                    source={{ uri: item.thumbnailUrl }}
                    recyclingKey={item.id}
                    rounded="input"
                    decorative
                  />
                  {selected && (
                    <View style={styles.badge}>
                      <Check size={20} color={colors.white} aria-hidden />
                    </View>
                  )}
                </Pressable>
              );
            }}
          />
        )
      )}
    </ModalScreen>
  );
}

const cellWidth = `${100 / COLUMNS - 2}%` as const;

const styles = StyleSheet.create({
  grid: { gap: spacing.s, paddingBottom: spacing.l },
  row: { gap: spacing.s },
  cell: {
    width: cellWidth,
    borderWidth: borderWidth.nail,
    borderColor: colors.white,
    borderRadius: radius.input,
  },
  selected: { borderColor: colors.ink },
  disabled: { opacity: 0.4 },
  badge: {
    position: "absolute",
    top: spacing.xs,
    right: spacing.xs,
    padding: spacing.xs,
    borderRadius: radius.full,
    backgroundColor: colors.ink,
  },
  skeletons: { flexDirection: "row", flexWrap: "wrap", gap: spacing.s },
  skeleton: { width: cellWidth },
});
