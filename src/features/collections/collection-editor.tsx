import { randomUUID } from "expo-crypto";
import { router } from "expo-router";
import { useRef, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { View } from "react-native";

import { useCategories } from "@/api/categories";
import { AppText } from "@/components/app-text";
import { Button } from "@/components/button";
import { ChoiceField } from "@/components/choice-field";
import { LoadNotice } from "@/components/load-notice";
import { LocalizedField } from "@/components/localized-field";
import { useMessage } from "@/components/message-provider";
import { Notice } from "@/components/notice";
import { Screen, type ScreenScrollRef } from "@/components/screen";
import { ScreenHeader } from "@/components/screen-header";
import type { TextFieldRef } from "@/components/text-field";
import { useLeaveGuard } from "@/components/use-leave-guard";
import { NEW_ITEM } from "@/constants/routes";
import {
  COLLECTION_PHOTOS_MAX,
  PANEL_THEMES,
  type CategoryResponse,
} from "@/contracts/admin-v1";
import {
  collectionFormSchema,
  FIELD_PATHS,
  toFormValues,
  type CollectionFormValues,
  type FieldPath,
  type FormErrors,
} from "@/features/collections/collection-form";
import { DeleteCollection } from "@/features/collections/delete-collection";
import { sameColorNeighbours } from "@/features/collections/same-color-neighbours";
import { THEME_COLORS } from "@/features/collections/theme-colors";
import { useSaveCollection } from "@/features/collections/use-save-collection";
import { PhotosField } from "@/features/photos/photos-field";
import { useFormDraft } from "@/hooks/use-form-draft";
import { errorText, fieldErrorText } from "@/i18n/error-text";
import { fill } from "@/i18n/fill";
import { useI18n } from "@/i18n/provider";
import { isEqual } from "@/lib/changed-fields";
import { draftKeys } from "@/lib/drafts";
import { oneLine } from "@/lib/one-line";

interface CollectionEditorProps {
  title: string;
  /** `null` for one that does not exist yet. */
  category: CategoryResponse | null;
  /** The server no longer has it. */
  onGone: () => void;
}

export function CollectionEditor({
  title,
  category,
  onGone,
}: CollectionEditorProps) {
  const { t } = useI18n();
  const { showMessage } = useMessage();
  const categories = useCategories();
  const id = category?.id ?? NEW_ITEM;
  // What was loaded: only what differs from it is sent.
  const [initial] = useState(() => ({
    ...toFormValues(category),
    newId: category ? null : randomUUID(),
  }));
  const form = useForm<CollectionFormValues>({ defaultValues: initial });
  const values = { ...initial, ...useWatch({ control: form.control }) };
  const current = collectionFormSchema.parse(values);
  const draft = useFormDraft({
    key: draftKeys.category(id),
    schema: collectionFormSchema,
    form,
  });
  const dirty = !isEqual(
    { ...current, newId: null },
    { ...initial, newId: null },
  );
  const guard = useLeaveGuard({ active: dirty, onDiscard: draft.clear });
  const [errors, setErrors] = useState<FormErrors>({});
  const nameEs = useRef<TextFieldRef>(null);
  const nameEn = useRef<TextFieldRef>(null);
  const descriptionEs = useRef<TextFieldRef>(null);
  const descriptionEn = useRef<TextFieldRef>(null);
  const scroll = useRef<ScreenScrollRef>(null);
  const offsets = useRef({ theme: 0, imageIds: 0 });

  /** Deletes the draft and lets the screen be left. */
  function finish() {
    draft.clear();
    guard.allowLeave();
  }

  function showErrors(next: FormErrors) {
    setErrors(next);
    const first = FIELD_PATHS.find((path) => next[path]);
    // Focusing an input also scrolls to it.
    if (first === "name.es") nameEs.current?.focus();
    if (first === "name.en") nameEn.current?.focus();
    if (first === "description.es") descriptionEs.current?.focus();
    if (first === "description.en") descriptionEn.current?.focus();
    if (first === "theme" || first === "imageIds") {
      scroll.current?.scrollTo({ y: offsets.current[first] });
    }
  }

  function clearErrors(...paths: FieldPath[]) {
    setErrors((previous) => {
      const next = { ...previous };
      for (const path of paths) delete next[path];
      return next;
    });
  }

  const saving = useSaveCollection({
    category,
    initial,
    form,
    onErrors: showErrors,
    onSaved: (message) => {
      finish();
      showMessage(message);
      router.back();
    },
    onGone: () => {
      draft.clear();
      onGone();
    },
  });

  function changeText(
    field: "name" | "description",
    next: { es: string; en: string },
  ) {
    const clean = { es: oneLine(next.es), en: oneLine(next.en) };
    if (clean.es !== current[field].es) clearErrors(`${field}.es`);
    if (clean.en !== current[field].en) clearErrors(`${field}.en`);
    form.setValue(field, clean);
  }

  const errorOf = (path: FieldPath) => {
    const code = errors[path];
    return code && fieldErrorText(t, code);
  };
  const labels: Record<FieldPath, string> = {
    "name.es": `${t.collections.name} (${t.common.languages.es})`,
    "name.en": `${t.collections.name} (${t.common.languages.en})`,
    "description.es": `${t.collections.description} (${t.common.languages.es})`,
    "description.en": `${t.collections.description} (${t.common.languages.en})`,
    theme: t.collections.color,
    imageIds: t.collections.photos,
  };
  const wrong = FIELD_PATHS.filter((path) => errors[path]);
  const neighbours = current.theme
    ? sameColorNeighbours(categories.data ?? [], id, current.theme)
    : [];

  return (
    <Screen
      scroll
      scrollRef={scroll}
      footer={
        <>
          {wrong.length > 0 && (
            <Notice
              tone="danger"
              title={fill(t.collections.checkFields, {
                fields: wrong.map((path) => labels[path]).join(", "),
              })}
            />
          )}
          {saving.failure !== null && (
            <Notice
              tone="danger"
              title={
                category ? t.collections.saveFailed : t.collections.createFailed
              }
              text={errorText(t, saving.failure)}
            />
          )}
          <Button
            label={category ? t.collections.saveChanges : t.collections.create}
            loading={saving.saving}
            onPress={saving.save}
          />
        </>
      }
    >
      <ScreenHeader title={title} back />
      <AppText color="mauveGray">{t.collections.required}</AppText>
      {!category && (
        <LoadNotice
          error={categories.error}
          hasData={categories.data !== undefined}
          onRetry={() => void categories.refetch()}
          retrying={categories.isFetching}
        />
      )}
      {draft.restored && (
        <Notice
          tone="info"
          title={t.collections.restored}
          action={{
            label: t.common.discard,
            onPress: () => {
              draft.clear();
              form.reset(initial);
              setErrors({});
            },
          }}
        />
      )}
      <LocalizedField
        label={t.collections.name}
        value={current.name}
        onChange={(next) => changeText("name", next)}
        errors={{ es: errorOf("name.es"), en: errorOf("name.en") }}
        refs={{ es: nameEs, en: nameEn }}
      />
      <LocalizedField
        label={t.collections.description}
        value={current.description}
        onChange={(next) => changeText("description", next)}
        errors={{
          es: errorOf("description.es"),
          en: errorOf("description.en"),
        }}
        refs={{ es: descriptionEs, en: descriptionEn }}
        multiline
      />
      <View
        onLayout={(event) => {
          offsets.current.theme = event.nativeEvent.layout.y;
        }}
      >
        <ChoiceField
          label={t.collections.color}
          layout="column"
          options={PANEL_THEMES.map((theme) => ({
            id: theme,
            label: t.collections.themes[theme],
            swatch: THEME_COLORS[theme],
          }))}
          value={current.theme}
          onChange={(theme) => {
            clearErrors("theme");
            form.setValue("theme", theme);
          }}
          error={errorOf("theme")}
        />
      </View>
      {neighbours.length > 0 && (
        <Notice
          tone="info"
          title={fill(t.collections.sameColorChosen, {
            names: neighbours
              .map((item) => item.name.es)
              .join(t.collections.and),
          })}
        />
      )}
      <View
        onLayout={(event) => {
          offsets.current.imageIds = event.nativeEvent.layout.y;
        }}
      >
        <PhotosField
          label={t.collections.photos}
          slot={draftKeys.category(id)}
          value={current.images}
          onChange={(images) => {
            clearErrors("imageIds");
            form.setValue("images", images);
          }}
          max={COLLECTION_PHOTOS_MAX}
          help={fill(t.collections.photosHelp, { max: COLLECTION_PHOTOS_MAX })}
          error={errorOf("imageIds")}
        />
      </View>
      {category && (
        <DeleteCollection
          category={category}
          disabled={saving.saving}
          onDeleted={() => {
            finish();
            showMessage(t.collections.deleted);
            router.back();
          }}
          onGone={() => {
            draft.clear();
            onGone();
          }}
        />
      )}
      {guard.sheet}
    </Screen>
  );
}
