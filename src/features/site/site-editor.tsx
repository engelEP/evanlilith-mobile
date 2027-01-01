import { createRef, useEffect, useState } from "react";
import { useForm, useWatch } from "react-hook-form";

import { ApiError } from "@/api/errors";
import { useUpdateSettings } from "@/api/settings";
import { Button } from "@/components/button";
import { useMessage } from "@/components/message-provider";
import { ModalScreen } from "@/components/modal-screen";
import { Notice } from "@/components/notice";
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
  fieldPaths,
  siteChanges,
  siteSchema,
  toFormValues,
  type FieldPath,
  type SitePanelId,
  type SiteValues,
} from "@/features/site/site-form";
import { useFormDraft } from "@/hooks/use-form-draft";
import { errorText } from "@/i18n/error-text";
import { useI18n } from "@/i18n/provider";
import { draftKeys } from "@/lib/drafts";

export interface SiteEditorProps {
  panel: SitePanelId;
  settings: SettingsResponse;
  /** `unsaved` when what was typed stays as a draft. */
  onClose: (unsaved: boolean) => void;
}

/** One panel of the screen, saved on its own. Closing it keeps the draft. */
export function SiteEditor({ panel, settings, onClose }: SiteEditorProps) {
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
    key: draftKeys.site(panel),
    schema: siteSchema,
    form,
  });
  const [errors, setErrors] = useState<Record<string, FieldCode>>({});
  const [wrong, setWrong] = useState<{ path: FieldPath } | null>(null);
  const [refs] = useState<FieldRefs>(
    () =>
      new Map(
        fieldPaths(panel).map((path) => [path, createRef<TextFieldRef>()]),
      ),
  );
  const saving = update.isPending;
  const { changed } = siteChanges(panel, loaded, { contact, texts });

  // After the save ends, so that the input accepts the focus.
  useEffect(() => {
    if (wrong && !saving) refs.get(wrong.path)?.current?.focus();
  }, [wrong, saving, refs]);

  function showErrors(found: Record<string, FieldCode>) {
    setErrors(found);
    const path = fieldPaths(panel).find((candidate) => found[candidate]);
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
    const changes = siteChanges(panel, loaded, form.getValues());
    showErrors(changes.errors);
    if (Object.keys(changes.errors).length > 0 || !changes.changed) return;
    update.mutate(changes.update, {
      onSuccess: () => {
        draft.clear();
        showMessage(t.site.saved);
        onClose(false);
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
    <ModalScreen
      title={panel === "contact" ? t.site.panels.contact : t.site.editText}
      onClose={() => onClose(changed)}
      busy={saving}
      scroll
      footer={
        <>
          {failure !== null && (
            <Notice tone="danger" title={t.site.saveFailed} text={failure} />
          )}
          <Button
            label={t.common.save}
            loading={saving}
            disabled={!changed}
            onPress={save}
          />
        </>
      }
    >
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
      {panel === "contact" ? (
        CHANNELS.map((name) => (
          <SiteContactField key={name} name={name} {...fieldProps} />
        ))
      ) : (
        <SiteTextField name={panel} {...fieldProps} />
      )}
    </ModalScreen>
  );
}
