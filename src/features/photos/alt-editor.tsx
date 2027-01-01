import { useRef, useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { StyleSheet } from "react-native";
import { z } from "zod";

import { ApiError } from "@/api/errors";
import { useUpdateImage } from "@/api/images";
import { Button } from "@/components/button";
import { LocalizedField } from "@/components/localized-field";
import { useMessage } from "@/components/message-provider";
import { Notice } from "@/components/notice";
import { PhotoFrame } from "@/components/photo-frame";
import type { TextFieldRef } from "@/components/text-field";
import {
  imageUpdate,
  type FieldCode,
  type ImageResponse,
} from "@/contracts/admin-v1";
import { ModalScreen } from "@/components/modal-screen";
import { altMaxLength } from "@/features/photos/photo-limits";
import { useFormDraft } from "@/hooks/use-form-draft";
import { errorText, fieldErrorText } from "@/i18n/error-text";
import { LOCALES } from "@/i18n/language";
import { useI18n } from "@/i18n/provider";
import { isEqual } from "@/lib/changed-fields";
import { fieldErrors } from "@/lib/field-errors";

const formValues = z.object({
  alt: z.object({ es: z.string(), en: z.string() }),
});

export interface AltEditorProps {
  image: ImageResponse;
  onClose: () => void;
  onSaved: (image: ImageResponse) => void;
}

/** The description of a photo that is already uploaded. */
export function AltEditor({ image, onClose, onSaved }: AltEditorProps) {
  const { t } = useI18n();
  const { showMessage } = useMessage();
  const update = useUpdateImage();
  const form = useForm({ defaultValues: { alt: image.alt } });
  const draft = useFormDraft({
    key: `photo-alt:${image.id}`,
    schema: formValues,
    form,
  });
  const alt = useWatch({ control: form.control, name: "alt" });
  const [errors, setErrors] = useState<Record<string, FieldCode>>({});
  const esRef = useRef<TextFieldRef>(null);
  const enRef = useRef<TextFieldRef>(null);
  const refs = { es: esRef, en: enRef };

  function showErrors(next: Record<string, FieldCode>) {
    setErrors(next);
    const first = LOCALES.find((locale) => next[`alt.${locale}`]);
    if (first) refs[first].current?.focus();
  }

  function save() {
    if (update.isPending) return;
    if (isEqual(alt, image.alt)) {
      draft.clear();
      onClose();
      return;
    }
    const found = fieldErrors(imageUpdate, { alt });
    showErrors(found);
    if (Object.keys(found).length > 0) return;
    update.mutate(
      { id: image.id, alt },
      {
        onSuccess: (saved) => {
          draft.clear();
          showMessage(t.photos.altSaved);
          onSaved(saved);
        },
        onError: (error) => {
          if (error instanceof ApiError) showErrors(error.fields);
        },
      },
    );
  }

  const textOf = (locale: (typeof LOCALES)[number]) => {
    const code = errors[`alt.${locale}`];
    return code && fieldErrorText(t, code);
  };

  return (
    <ModalScreen
      title={t.photos.altTitle}
      onClose={onClose}
      busy={update.isPending}
      scroll
      footer={
        <>
          {update.isError && (
            <Notice
              tone="danger"
              title={t.photos.altSaveFailed}
              text={errorText(t, update.error)}
            />
          )}
          <Button
            label={t.common.save}
            loading={update.isPending}
            onPress={save}
          />
        </>
      }
    >
      <Notice tone="info" title={t.photos.altWarning} />
      {draft.restored && (
        <Notice
          tone="info"
          title={t.photos.altRestored}
          action={{
            label: t.photos.altDiscard,
            onPress: () => {
              draft.clear();
              form.reset();
              setErrors({});
            },
          }}
        />
      )}
      <PhotoFrame
        source={{ uri: image.url }}
        decorative
        style={styles.preview}
      />
      <Controller
        control={form.control}
        name="alt"
        render={({ field }) => (
          <LocalizedField
            label={t.photos.altLabel}
            help={t.photos.altHelp}
            value={field.value}
            maxLength={altMaxLength}
            multiline
            disabled={update.isPending}
            refs={refs}
            errors={{ es: textOf("es"), en: textOf("en") }}
            onChange={(value) => {
              setErrors({});
              field.onChange(value);
            }}
          />
        )}
      />
    </ModalScreen>
  );
}

const styles = StyleSheet.create({
  preview: { width: "50%", alignSelf: "center" },
});
