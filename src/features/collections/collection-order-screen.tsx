import { router } from "expo-router";
import { useRef, useState } from "react";
import { StyleSheet, View } from "react-native";

import { useCategories, useOrderCategories } from "@/api/categories";
import { errorCodeOf } from "@/api/errors";
import { Button } from "@/components/button";
import { LoadNotice } from "@/components/load-notice";
import { useMessage } from "@/components/message-provider";
import { Notice } from "@/components/notice";
import { OrderList } from "@/components/order-list";
import { Screen } from "@/components/screen";
import { ScreenHeader } from "@/components/screen-header";
import { Skeleton } from "@/components/skeleton";
import { useLeaveGuard } from "@/components/use-leave-guard";
import { ERROR_CODES } from "@/contracts/admin-v1";
import { CollectionPanel } from "@/features/collections/collection-panel";
import { NeighboursNotice } from "@/features/collections/neighbours-notice";
import { applyOrder } from "@/lib/apply-order";
import { errorText } from "@/i18n/error-text";
import { useI18n } from "@/i18n/provider";
import { spacing } from "@/theme/tokens";

const SKELETON_HEIGHT = 112;

export function CollectionOrderScreen() {
  const { t } = useI18n();
  const { showMessage } = useMessage();
  const categories = useCategories();
  const order = useOrderCategories();
  const busy = useRef(false);
  /** The wanted order, only once something was moved. */
  const [wanted, setWanted] = useState<string[] | null>(null);
  const [failure, setFailure] = useState<unknown>(null);
  const [stale, setStale] = useState(false);

  const list = categories.data;
  const items = applyOrder(list ?? [], wanted);
  const changed = items.some((item, index) => item.id !== list?.[index]?.id);
  const guard = useLeaveGuard({ active: changed, onDiscard: () => {} });

  function save() {
    if (busy.current || !changed) return;
    busy.current = true;
    setFailure(null);
    setStale(false);
    order.mutate(
      items.map((item) => item.id),
      {
        onSuccess: () => {
          showMessage(t.collections.orderSaved);
          guard.allowLeave();
          router.back();
        },
        onError: (error) => {
          const code = errorCodeOf(error);
          if (code === ERROR_CODES.conflict || code === ERROR_CODES.notFound) {
            // The hook is loading the new list already.
            setWanted(null);
            setStale(true);
          } else {
            setFailure(error);
          }
        },
        onSettled: () => {
          busy.current = false;
        },
      },
    );
  }

  return (
    <Screen
      footer={
        <>
          {failure !== null && (
            <Notice
              tone="danger"
              title={t.collections.saveFailed}
              text={errorText(t, failure)}
            />
          )}
          <Button
            label={t.collections.saveOrder}
            disabled={!changed}
            loading={order.isPending}
            onPress={save}
          />
        </>
      }
    >
      <ScreenHeader title={t.collections.orderTitle} back />
      {categories.isPending ? (
        <Skeleton height={SKELETON_HEIGHT} rounded="card" announce />
      ) : (
        <OrderList
          items={items}
          keyOf={(item) => item.id}
          nameOf={(item) => item.name.es}
          disabled={order.isPending}
          onChange={(next) => {
            setStale(false);
            setWanted(next.map((item) => item.id));
          }}
          renderItem={(item) => <CollectionPanel category={item} />}
          header={
            <View style={styles.header}>
              <LoadNotice
                error={categories.error}
                hasData={list !== undefined}
                onRetry={() => void categories.refetch()}
                retrying={categories.isFetching}
              />
              {stale && (
                <Notice
                  tone="danger"
                  title={t.collections.orderChangedTitle}
                  text={t.collections.orderChanged}
                />
              )}
              <NeighboursNotice categories={items} />
            </View>
          }
        />
      )}
      {guard.sheet}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { gap: spacing.m },
});
