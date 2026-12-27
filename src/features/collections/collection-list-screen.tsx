import { router } from "expo-router";
import { useState } from "react";
import { FlatList, RefreshControl, StyleSheet, View } from "react-native";

import { useCategories } from "@/api/categories";
import { Button } from "@/components/button";
import { EmptyState } from "@/components/empty-state";
import { LoadNotice } from "@/components/load-notice";
import { Screen } from "@/components/screen";
import { ScreenHeader } from "@/components/screen-header";
import { Skeleton } from "@/components/skeleton";
import { collectionRoute, NEW_ITEM, ROUTES } from "@/constants/routes";
import type { CategoryResponse } from "@/contracts/admin-v1";
import { CollectionPanel } from "@/features/collections/collection-panel";
import { NeighboursNotice } from "@/features/collections/neighbours-notice";
import { fill } from "@/i18n/fill";
import { useI18n } from "@/i18n/provider";
import { colors, spacing } from "@/theme/tokens";

const SKELETON_KEYS = ["first", "second", "third"];
const SKELETON_HEIGHT = 112;

export function CollectionListScreen() {
  const { t } = useI18n();
  const categories = useCategories();
  const [pulling, setPulling] = useState(false);
  const list = categories.data;

  async function refresh() {
    setPulling(true);
    await categories.refetch();
    setPulling(false);
  }

  const add = {
    label: t.collections.add,
    onPress: () => router.push(collectionRoute(NEW_ITEM)),
  };

  return (
    <Screen
      edges={["top", "left", "right"]}
      footer={list && list.length > 0 ? <Button {...add} /> : undefined}
    >
      <ScreenHeader title={t.collections.title} />
      {categories.isPending ? (
        <View style={styles.list}>
          {SKELETON_KEYS.map((key, index) => (
            <Skeleton
              key={key}
              height={SKELETON_HEIGHT}
              rounded="card"
              announce={index === 0}
            />
          ))}
        </View>
      ) : (
        <FlatList
          data={list ?? []}
          keyExtractor={(category) => category.id}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl
              refreshing={pulling}
              onRefresh={() => void refresh()}
              colors={[colors.violet]}
            />
          }
          ListHeaderComponent={
            <View style={styles.list}>
              <LoadNotice
                error={categories.error}
                hasData={list !== undefined}
                onRetry={() => void categories.refetch()}
                retrying={categories.isFetching}
              />
              <NeighboursNotice categories={list ?? []} />
              {list && list.length > 1 && (
                <Button
                  variant="secondary"
                  label={t.collections.changeOrder}
                  onPress={() => router.push(ROUTES.collectionOrder)}
                />
              )}
            </View>
          }
          ListEmptyComponent={
            list ? (
              <EmptyState text={t.collections.empty} action={add} />
            ) : undefined
          }
          renderItem={({ item }) => <CollectionRow category={item} />}
        />
      )}
    </Screen>
  );
}

function CollectionRow({ category }: { category: CategoryResponse }) {
  const { t } = useI18n();
  const count = (total: number, one: string, many: string) =>
    total === 1 ? one : fill(many, { count: total });
  const details = [
    count(
      category.images.length,
      t.collections.onePhoto,
      t.collections.photoCount,
    ),
    count(
      category.productCount,
      t.collections.oneProduct,
      t.collections.productCount,
    ),
  ];
  return (
    <CollectionPanel
      category={category}
      details={details}
      onPress={() => router.push(collectionRoute(category.id))}
    />
  );
}

const styles = StyleSheet.create({
  list: { gap: spacing.m, paddingBottom: spacing.m },
});
