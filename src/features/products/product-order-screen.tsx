import { router } from "expo-router";
import { useState } from "react";

import { errorCodeOf } from "@/api/errors";
import { useFeaturedProducts, useOrderProducts } from "@/api/products";
import { AppText } from "@/components/app-text";
import { Button } from "@/components/button";
import { EmptyState } from "@/components/empty-state";
import { LoadNotice } from "@/components/load-notice";
import { useMessage } from "@/components/message-provider";
import { Notice } from "@/components/notice";
import { OrderList } from "@/components/order-list";
import { Screen } from "@/components/screen";
import { ScreenHeader } from "@/components/screen-header";
import { useLeaveGuard } from "@/components/use-leave-guard";
import { ERROR_CODES } from "@/contracts/admin-v1";
import { ProductListSkeleton } from "@/features/products/product-list-skeleton";
import { ProductSummary } from "@/features/products/product-row";
import { errorText } from "@/i18n/error-text";
import { useI18n } from "@/i18n/provider";
import { applyOrder } from "@/lib/apply-order";
import { isEqual } from "@/lib/changed-fields";

export function ProductOrderScreen() {
  const { t } = useI18n();
  const { showMessage } = useMessage();
  const products = useFeaturedProducts();
  const save = useOrderProducts();
  const [order, setOrder] = useState<string[] | null>(null);
  const [failure, setFailure] = useState<unknown>(null);

  const list = products.data;
  const items = applyOrder(list ?? [], order);
  const ids = items.map((item) => item.id);
  const changed = !isEqual(
    ids,
    (list ?? []).map((item) => item.id),
  );
  const guard = useLeaveGuard({
    active: changed,
    onDiscard: () => setOrder(null),
  });

  const conflict =
    failure !== null &&
    (errorCodeOf(failure) === ERROR_CODES.conflict ||
      errorCodeOf(failure) === ERROR_CODES.notFound);

  function submit() {
    if (!changed || save.isPending) return;
    setFailure(null);
    save.mutate(ids, {
      onSuccess: () => {
        showMessage(t.products.savedOrder);
        guard.allowLeave();
        router.back();
      },
      onError: (error) => {
        setFailure(error);
        const code = errorCodeOf(error);
        // The list is being read again: the old order means nothing on it.
        if (code === ERROR_CODES.conflict || code === ERROR_CODES.notFound) {
          setOrder(null);
        }
      },
    });
  }

  return (
    <Screen
      footer={
        <>
          {failure !== null && (
            <Notice
              tone={conflict ? "info" : "danger"}
              title={
                conflict ? t.products.orderConflict : t.products.saveFailed
              }
              text={
                conflict ? t.products.orderConflictText : errorText(t, failure)
              }
            />
          )}
          <Button
            label={t.products.saveOrder}
            loading={save.isPending}
            disabled={!changed}
            onPress={submit}
          />
        </>
      }
    >
      <ScreenHeader title={t.products.orderTitle} back />
      <LoadNotice
        error={products.error}
        hasData={list !== undefined}
        onRetry={() => void products.refetch()}
        retrying={products.isFetching}
      />
      {list?.length === 0 ? (
        <EmptyState text={t.products.orderEmpty} />
      ) : list ? (
        <OrderList
          items={items}
          keyOf={(item) => item.id}
          nameOf={(item) => item.name.es || t.products.noName}
          renderItem={(item) => <ProductSummary product={item} />}
          onChange={(next) => {
            setFailure(null);
            setOrder(next.map((item) => item.id));
          }}
          header={<AppText>{t.products.orderHelp}</AppText>}
          disabled={save.isPending}
        />
      ) : (
        !products.error && <ProductListSkeleton />
      )}
      {guard.sheet}
    </Screen>
  );
}
