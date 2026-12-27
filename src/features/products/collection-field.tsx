import { router } from "expo-router";

import { useCategories } from "@/api/categories";
import { ChoiceField } from "@/components/choice-field";
import { LoadNotice } from "@/components/load-notice";
import { Notice } from "@/components/notice";
import { Skeleton } from "@/components/skeleton";
import { collectionRoute, NEW_ITEM } from "@/constants/routes";
import { useI18n } from "@/i18n/provider";
import { TOUCH_TARGET } from "@/theme/tokens";

interface CollectionFieldProps {
  value: string | null;
  onChange: (id: string) => void;
  error?: string;
  disabled?: boolean;
}

export function CollectionField({
  value,
  onChange,
  error,
  disabled,
}: CollectionFieldProps) {
  const { t, locale } = useI18n();
  const categories = useCategories();
  const list = categories.data;

  return (
    <>
      <LoadNotice
        error={categories.error}
        hasData={list !== undefined}
        onRetry={() => void categories.refetch()}
        retrying={categories.isFetching}
      />
      {!list && !categories.error && (
        <Skeleton height={TOUCH_TARGET * 2} announce />
      )}
      {list?.length === 0 && (
        <Notice
          tone="info"
          title={t.products.noCollections}
          text={t.products.noCollectionsText}
          action={{
            label: t.products.createCollection,
            onPress: () => router.push(collectionRoute(NEW_ITEM)),
          }}
        />
      )}
      {list && list.length > 0 && (
        <ChoiceField
          label={t.products.collection}
          layout="column"
          options={list.map((item) => ({
            id: item.id,
            label: item.name[locale] || item.name.es,
          }))}
          value={value}
          onChange={onChange}
          error={error}
          disabled={disabled}
        />
      )}
    </>
  );
}
