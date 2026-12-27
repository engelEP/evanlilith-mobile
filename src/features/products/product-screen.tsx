import { router } from "expo-router";
import { useState } from "react";

import { errorCodeOf } from "@/api/errors";
import { useFeaturedProducts, useProduct } from "@/api/products";
import { LoadNotice } from "@/components/load-notice";
import { Notice } from "@/components/notice";
import { Screen } from "@/components/screen";
import { ScreenHeader } from "@/components/screen-header";
import { Skeleton } from "@/components/skeleton";
import { NEW_ITEM, ROUTES } from "@/constants/routes";
import { ERROR_CODES, FEATURED_MAX } from "@/contracts/admin-v1";
import { ProductEditor } from "@/features/products/product-editor";
import { useI18n } from "@/i18n/provider";
import { draftKeys, removeDraft } from "@/lib/drafts";
import { TOUCH_TARGET } from "@/theme/tokens";

/** `id` is `NEW_ITEM` for one that does not exist yet. */
export function ProductScreen({ id }: { id: string }) {
  const { t } = useI18n();
  const query = useProduct(id);
  const [gone, setGone] = useState(false);
  const isNew = id === NEW_ITEM;
  const featured = useFeaturedProducts({ enabled: isNew });
  const ready = isNew ? !featured.isPending : query.data !== undefined;

  const missing =
    gone ||
    (query.error !== null && errorCodeOf(query.error) === ERROR_CODES.notFound);

  if (!missing && ready) {
    return (
      <ProductEditor
        product={query.data}
        startsFeatured={(featured.data?.length ?? 0) < FEATURED_MAX}
        loadError={query.error}
        reload={query.refetch}
        onGone={() => setGone(true)}
      />
    );
  }

  return (
    <Screen>
      <ScreenHeader title={t.products.product} back />
      {missing ? (
        <Notice
          tone="danger"
          title={t.products.gone}
          text={t.products.goneText}
          action={{
            label: t.products.backToList,
            onPress: () => {
              removeDraft(draftKeys.product(id));
              router.dismissTo(ROUTES.products);
            },
          }}
        />
      ) : query.error ? (
        <LoadNotice
          error={query.error}
          hasData={false}
          onRetry={() => void query.refetch()}
          retrying={query.isFetching}
        />
      ) : (
        <>
          <Skeleton aspectRatio={4 / 5} rounded="card" announce />
          <Skeleton height={TOUCH_TARGET} />
          <Skeleton height={TOUCH_TARGET} />
        </>
      )}
    </Screen>
  );
}
