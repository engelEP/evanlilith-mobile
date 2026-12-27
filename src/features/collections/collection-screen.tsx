import { router } from "expo-router";
import { useState } from "react";

import { useCategories } from "@/api/categories";
import { Button } from "@/components/button";
import { LoadNotice } from "@/components/load-notice";
import { Notice } from "@/components/notice";
import { Screen } from "@/components/screen";
import { ScreenHeader } from "@/components/screen-header";
import { Skeleton } from "@/components/skeleton";
import { NEW_ITEM } from "@/constants/routes";
import { CollectionEditor } from "@/features/collections/collection-editor";
import { useI18n } from "@/i18n/provider";

const FIELD_HEIGHT = 160;
const SKELETON_KEYS = ["name", "description", "color"];

/** `id` is `NEW_ITEM` for one that does not exist yet. */
export function CollectionScreen({ id }: { id: string }) {
  const { t } = useI18n();
  const categories = useCategories();
  const isNew = id === NEW_ITEM;
  const found = categories.data?.find((category) => category.id === id);
  // Kept, so that a reload never takes the form away from under the fingers.
  const [kept, setKept] = useState(found);
  if (found && found !== kept) setKept(found);
  const category = found ?? kept;
  const [gone, setGone] = useState(false);

  const title = isNew ? t.collections.newTitle : t.collections.editTitle;

  if (!gone && (isNew || category)) {
    return (
      <CollectionEditor
        title={title}
        category={category ?? null}
        onGone={() => setGone(true)}
      />
    );
  }

  return (
    <Screen scroll>
      <ScreenHeader title={title} back />
      {!gone && categories.isFetching ? (
        SKELETON_KEYS.map((key, index) => (
          <Skeleton
            key={key}
            height={FIELD_HEIGHT}
            rounded="card"
            announce={index === 0}
          />
        ))
      ) : !gone && !categories.data ? (
        <LoadNotice
          error={categories.error}
          hasData={false}
          onRetry={() => void categories.refetch()}
        />
      ) : (
        <>
          <Notice tone="info" title={t.collections.gone} />
          <Button label={t.collections.backToList} onPress={router.back} />
        </>
      )}
    </Screen>
  );
}
