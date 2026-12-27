import { createRef, useEffect, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { StyleSheet, View } from "react-native";

import { ApiError } from "@/api/errors";
import { useSettings, useUpdateSettings } from "@/api/settings";
import { AppText } from "@/components/app-text";
import { Button } from "@/components/button";
import { LoadNotice } from "@/components/load-notice";
import { useMessage } from "@/components/message-provider";
import { Notice } from "@/components/notice";
import { Screen } from "@/components/screen";
import { ScreenHeader } from "@/components/screen-header";
import { Skeleton } from "@/components/skeleton";
import type { TextFieldRef } from "@/components/text-field";
import {
  ERROR_CODES,
  type FieldCode,
  type SettingsResponse,
} from "@/contracts/admin-v1";
import { CHANNELS } from "@/features/site/contact";
import {
  SiteContactField,
  SiteTextField,
  type FieldRefs,
} from "@/features/site/site-fields";
import {
  FIELD_PATHS,
  siteChanges,
  siteSchema,
  TEXT_KEYS,
  toFormValues,
  type FieldPath,
  type SiteValues,
} from "@/features/site/site-form";
import { useFormDraft } from "@/hooks/use-form-draft";
import { errorText } from "@/i18n/error-text";
import { useI18n } from "@/i18n/provider";
import { draftKeys } from "@/lib/drafts";
import { spacing, TOUCH_TARGET } from "@/theme/tokens";

const EDGES = ["top", "left", "right"] as const;
const SKELETONS = 4;

export function SiteScreen() {
  const { t } = useI18n();
  const settings = useSettings();
  const retry = () => void settings.refetch();

  if (settings.data) {
    return (
      <SiteForm
        settings={settings.data}
        loadError={settings.error}
        onRetry={retry}
        retrying={settings.isRefetching}
      />
    );
  }

  return (
    <Screen scroll edges={EDGES}>
      <ScreenHeader title={t.site.title} />
      {settings.error ? (
        <LoadNotice
          error={settings.error}
          hasData={false}
          onRetry={retry}
          retrying={settings.isRefetching}
        />
      ) : (
        Array.from({ length: SKELETONS }, (_, position) => (
          <Skeleton
            key={`skeleton-${position}`}
            height={TOUCH_TARGET * 3}
            rounded="card"
            announce={position === 0}
          />
        ))
      )}
    </Screen>
  );
}

interface SiteFormProps {
  settings: SettingsResponse;
  loadError: unknown;
  onRetry: () => void;
  retrying: boolean;
}

function SiteForm({ settings, loadError, onRetry, retrying }: SiteFormProps) {
  const { t } = useI18n();
  const { showMessage } = useMessage();
  const update = useUpdateSettings();
  const loaded = toFormValues(settings);
  // Newer data of the website fills only the fields that were not touched.
  const form = useForm<SiteValues>({
    defaultValues: loaded,
    values: loaded,
    resetOptions: { keepDirtyValues: true },
  });
  const contact = useWatch({ control: form.control, name: "contact" });
  const texts = useWatch({ control: form.control, name: "texts" });
  const draft = useFormDraft({
    key: draftKeys.site,
    schema: siteSchema,
    form,
  });
  const [errors, setErrors] = useState<Record<string, FieldCode>>({});
  const [wrong, setWrong] = useState<{ path: FieldPath } | null>(null);
  const [refs] = useState<FieldRefs>(
    () => new Map(FIELD_PATHS.map((path) => [path, createRef<TextFieldRef>()])),
  );
  const saving = update.isPending;
  const { changed } = siteChanges(loaded, { contact, texts });

  // After the save ends, so that the input accepts the focus.
  useEffect(() => {
    if (wrong && !saving) refs.get(wrong.path)?.current?.focus();
  }, [wrong, saving, refs]);

  function showErrors(found: Record<string, FieldCode>) {
    setErrors(found);
    const path = FIELD_PATHS.find((candidate) => found[candidate]);
    if (path) setWrong({ path });
  }

  /** Replaces what is typed, also what was touched. */
  function replaceValues(values: SiteValues) {
    draft.clear();
    form.reset(values, { keepDirtyValues: false });
    setErrors({});
  }

  function save() {
    if (saving) return;
    update.reset();
    const changes = siteChanges(loaded, form.getValues());
    showErrors(changes.errors);
    if (Object.keys(changes.errors).length > 0 || !changes.changed) return;
    update.mutate(changes.update, {
      onSuccess: (saved) => {
        replaceValues(toFormValues(saved));
        showMessage(t.site.saved);
      },
      onError: (error) => {
        if (error instanceof ApiError) showErrors(error.fields);
      },
    });
  }

  const failure = update.error
    ? errorText(t, update.error)
    : Object.keys(errors).length > 0
      ? t.errors.codes[ERROR_CODES.validationFailed]
      : null;
  const fieldProps = {
    control: form.control,
    errors,
    refs,
    disabled: saving,
    onEdit: (path: FieldPath) =>
      setErrors((current) =>
        Object.fromEntries(
          Object.entries(current).filter(([key]) => key !== path),
        ),
      ),
  };

  return (
    <Screen
      scroll
      edges={EDGES}
      footer={
        <>
          {failure !== null && (
            <Notice tone="danger" title={t.site.saveFailed} text={failure} />
          )}
          <Button
            label={t.site.save}
            loading={saving}
            disabled={!changed}
            onPress={save}
          />
        </>
      }
    >
      <ScreenHeader title={t.site.title} />
      <LoadNotice
        error={loadError}
        hasData
        onRetry={onRetry}
        retrying={retrying}
      />
      {draft.restored && (
        <Notice
          tone="info"
          title={t.site.restored}
          action={{
            label: t.common.discard,
            onPress: () => replaceValues(loaded),
          }}
        />
      )}
      <View style={styles.section}>
        <AppText variant="sectionTitle">{t.site.textsSection}</AppText>
        {TEXT_KEYS.map((key) => (
          <SiteTextField key={key} name={key} {...fieldProps} />
        ))}
      </View>
      <View style={styles.section}>
        <AppText variant="sectionTitle">{t.site.contactSection}</AppText>
        {CHANNELS.map((name) => (
          <SiteContactField key={name} name={name} {...fieldProps} />
        ))}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({ section: { gap: spacing.l } });
