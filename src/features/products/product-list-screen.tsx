import { router, useFocusEffect } from "expo-router";
import { X } from "lucide-react-native";
import { useCallback, useEffect, useRef, useState } from "react";
import { FlatList, RefreshControl, StyleSheet, View } from "react-native";

import { useQueryClient } from "@tanstack/react-query";

import { reloadPages } from "@/api/pages";
import { useProductPages } from "@/api/products";
import { queryKeys } from "@/api/query-keys";
import { Button } from "@/components/button";
import { ChoiceField } from "@/components/choice-field";
import { EmptyState } from "@/components/empty-state";
import { IconButton } from "@/components/icon-button";
import { LoadNotice } from "@/components/load-notice";
import { NextPage } from "@/components/next-page";
import { Notice } from "@/components/notice";
import { Screen } from "@/components/screen";
import { ScreenHeader } from "@/components/screen-header";
import { TextField } from "@/components/text-field";
import { NEW_ITEM, productRoute, ROUTES } from "@/constants/routes";
import type { ProductResponse } from "@/contracts/admin-v1";
import { productFormSchema } from "@/features/products/product-form";
import { ProductListSkeleton } from "@/features/products/product-list-skeleton";
import { ProductRow } from "@/features/products/product-row";
import {
  ALL_STATUSES,
  PRODUCT_FILTERS,
  type ProductFilterId,
} from "@/features/products/product-status";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { fill } from "@/i18n/fill";
import { useI18n } from "@/i18n/provider";
import { draftKeys, readDraft } from "@/lib/drafts";
import { colors, spacing } from "@/theme/tokens";

/** The list waits until the typing pauses. */
const SEARCH_DELAY_MS = 250;

/** The new product that was never saved, or `null`. */
function useUnfinished() {
  const [draft, setDraft] = useState<{ name: string } | null>(null);
  useFocusEffect(
    useCallback(() => {
      const stored = readDraft(draftKeys.product(NEW_ITEM), productFormSchema);
      setDraft(stored && { name: stored.name.es.trim() });
    }, []),
  );
  return draft;
}

export function ProductListScreen() {
  const { t } = useI18n();
  const client = useQueryClient();
  const unfinished = useUnfinished();
  const [filter, setFilter] = useState<ProductFilterId>(ALL_STATUSES);
  const [typed, setTyped] = useState("");
  const search = useDebouncedValue(typed, SEARCH_DELAY_MS).trim();
  const products = useProductPages({
    status: filter === ALL_STATUSES ? undefined : filter,
    search,
  });
  const [pulling, setPulling] = useState(false);
  const rows = useRef<FlatList<ProductResponse>>(null);
  const list = products.data;

  // Another list starts from its beginning.
  useEffect(() => {
    rows.current?.scrollToOffset({ offset: 0, animated: false });
  }, [filter, search]);
  const openNew = () => router.push(productRoute(NEW_ITEM));

  async function refresh() {
    setPulling(true);
    await reloadPages(client, queryKeys.products.pages);
    setPulling(false);
  }

  return (
    <Screen
      edges={["top", "left", "right"]}
      footer={<Button label={t.products.newProduct} onPress={openNew} />}
    >
      <ScreenHeader title={t.products.title} />
      <View style={styles.search}>
        <View style={styles.input}>
          <TextField
            label={t.products.search}
            value={typed}
            onChangeText={setTyped}
            autoCorrect={false}
            returnKeyType="search"
          />
        </View>
        {typed !== "" && (
          <IconButton
            icon={X}
            label={t.products.clearSearch}
            onPress={() => setTyped("")}
          />
        )}
      </View>
      <FlatList
        ref={rows}
        data={list ?? []}
        onEndReached={() => {
          if (products.hasNextPage && !products.isFetchingNextPage) {
            void products.fetchNextPage();
          }
        }}
        ListFooterComponent={
          <NextPage
            loading={products.isFetchingNextPage}
            failed={products.isFetchNextPageError}
            onRetry={() => void products.fetchNextPage()}
          />
        }
        keyboardShouldPersistTaps="handled"
        // The answer to the new search is on its way.
        style={products.isPlaceholderData && styles.waiting}
        keyExtractor={(product) => product.id}
        refreshControl={
          <RefreshControl
            refreshing={pulling}
            onRefresh={() => void refresh()}
            colors={[colors.violet]}
          />
        }
        ListHeaderComponent={
          <View style={styles.header}>
            <LoadNotice
              error={products.error}
              hasData={list !== undefined}
              onRetry={() => void products.refetch()}
              retrying={products.isFetching}
            />
            {unfinished && (
              <Notice
                tone="info"
                title={
                  unfinished.name
                    ? fill(t.products.unfinishedNamed, {
                        name: unfinished.name,
                      })
                    : t.products.unfinished
                }
                action={{
                  label: t.products.continueUnfinished,
                  onPress: openNew,
                }}
              />
            )}
            <ChoiceField
              label={t.products.filterLabel}
              layout="row"
              options={PRODUCT_FILTERS.map((id) => ({
                id,
                label: t.products.filters[id],
              }))}
              value={filter}
              onChange={setFilter}
            />
            <View style={styles.reorder}>
              <Button
                variant="text"
                label={t.products.reorder}
                onPress={() => router.push(ROUTES.productOrder)}
              />
            </View>
          </View>
        }
        ListEmptyComponent={
          list ? (
            <EmptyState
              text={
                search
                  ? fill(t.products.notFound, { text: search })
                  : t.products.empty[filter]
              }
            />
          ) : products.error ? undefined : (
            <ProductListSkeleton />
          )
        }
        renderItem={({ item }) => (
          <ProductRow
            product={item}
            onPress={() => router.push(productRoute(item.id))}
          />
        )}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  search: { flexDirection: "row", alignItems: "flex-end", gap: spacing.xs },
  input: { flex: 1 },
  waiting: { opacity: 0.5 },
  header: { gap: spacing.m, paddingBottom: spacing.s },
  reorder: { alignSelf: "flex-start" },
});
