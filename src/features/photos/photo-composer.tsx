import { useEffect, useRef, useState } from "react";
import { StyleSheet } from "react-native";

import { useReloadImages } from "@/api/images";
import { Button } from "@/components/button";
import { ConfirmSheet } from "@/components/confirm-sheet";
import { LocalizedField } from "@/components/localized-field";
import { Notice } from "@/components/notice";
import { PhotoFrame } from "@/components/photo-frame";
import type { TextFieldRef } from "@/components/text-field";
import {
  imageUpdate,
  type FieldCode,
  type ImageResponse,
} from "@/contracts/admin-v1";
import { ModalScreen } from "@/features/photos/modal-screen";
import { altMaxLength } from "@/features/photos/photo-limits";
import {
  changeUnfinished,
  removeUnfinished,
  useUnfinished,
} from "@/features/photos/unfinished-store";
import { UploadError, uploadPhoto } from "@/features/photos/upload-photo";
import { UploadProgress } from "@/features/photos/upload-progress";
import { errorText, fieldErrorText } from "@/i18n/error-text";
import { LOCALES } from "@/i18n/language";
import type { Messages } from "@/i18n/messages";
import { useI18n } from "@/i18n/provider";
import { fieldErrors } from "@/lib/field-errors";

export interface PhotoComposerProps {
  slot: string;
  /** The unfinished photo stays on the phone. */
  onClose: () => void;
  onDone: (image: ImageResponse) => void;
}

type Errors = Record<string, FieldCode>;

function describeFailure(t: Messages, error: UploadError) {
  switch (error.reason) {
    case "unusable":
      return { title: t.photos.unusableTitle, text: t.photos.unusable };
    case "refused":
      return { title: t.photos.failedTitle, text: t.photos.refused };
    case "lost":
      return { title: t.photos.lostTitle, text: t.photos.lost };
    case "cancelled":
      return { title: t.photos.failedTitle, text: t.photos.cancelled };
    case "failed":
      return {
        title: t.photos.failedTitle,
        text: errorText(t, error.source),
      };
  }
}

/** Describes the unfinished photo of a form and uploads it. */
export function PhotoComposer({ slot, onClose, onDone }: PhotoComposerProps) {
  const { t } = useI18n();
  const photo = useUnfinished(slot);
  const reloadImages = useReloadImages();
  const [errors, setErrors] = useState<Errors>({});
  const [failure, setFailure] = useState<UploadError | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [confirming, setConfirming] = useState(false);
  const upload = useRef<AbortController | null>(null);
  const esRef = useRef<TextFieldRef>(null);
  const enRef = useRef<TextFieldRef>(null);
  const refs = { es: esRef, en: enRef };

  useEffect(() => () => upload.current?.abort(), []);

  if (!photo) return null;
  const uploading = progress !== null;

  function showErrors(next: Errors) {
    setErrors(next);
    const first = LOCALES.find((locale) => next[`alt.${locale}`]);
    if (first) refs[first].current?.focus();
  }

  async function submit() {
    if (!photo || upload.current) return;
    const found = fieldErrors(imageUpdate, { alt: photo.alt });
    showErrors(found);
    if (Object.keys(found).length > 0) return;

    const controller = new AbortController();
    upload.current = controller;
    setFailure(null);
    setProgress(0);
    try {
      const image = await uploadPhoto({
        uri: photo.uri,
        alt: photo.alt,
        state: photo.state,
        signal: controller.signal,
        onState: (state) => changeUnfinished(slot, { state }),
        onProgress: setProgress,
      });
      removeUnfinished(slot);
      void reloadImages();
      onDone(image);
    } catch (error) {
      const problem =
        error instanceof UploadError ? error : new UploadError("failed");
      setFailure(problem);
      showErrors(problem.source?.fields ?? {});
      // The photo may be there already.
      if (problem.reason === "lost") void reloadImages();
    } finally {
      upload.current = null;
      setProgress(null);
    }
  }

  const textOf = (locale: (typeof LOCALES)[number]) => {
    const code = errors[`alt.${locale}`];
    return code && fieldErrorText(t, code);
  };
  const shown = failure && describeFailure(t, failure);

  return (
    <ModalScreen
      title={t.photos.newPhoto}
      onClose={onClose}
      scroll
      footer={
        <>
          {shown && <Notice tone="danger" {...shown} />}
          {uploading && (
            <UploadProgress label={t.photos.uploading} fraction={progress} />
          )}
          <Button
            label={failure ? t.common.retry : t.photos.upload}
            loading={uploading}
            disabled={failure?.reason === "unusable"}
            onPress={() => void submit()}
          />
          {uploading ? (
            <Button
              variant="text"
              label={t.photos.cancelUpload}
              onPress={() => upload.current?.abort()}
            />
          ) : (
            <Button
              variant="destructive"
              label={t.photos.discardPhoto}
              onPress={() => setConfirming(true)}
            />
          )}
        </>
      }
    >
      <PhotoFrame
        source={{ uri: photo.uri }}
        alt={t.photos.newPreview}
        style={styles.preview}
      />
      <LocalizedField
        label={t.photos.altLabel}
        help={t.photos.altHelp}
        value={photo.alt}
        maxLength={altMaxLength}
        multiline
        disabled={uploading}
        refs={refs}
        errors={{ es: textOf("es"), en: textOf("en") }}
        onChange={(alt) => {
          const changed = LOCALES.filter(
            (locale) => alt[locale] !== photo.alt[locale],
          );
          setErrors((current) =>
            Object.fromEntries(
              Object.entries(current).filter(
                ([path]) => !changed.some((l) => path === `alt.${l}`),
              ),
            ),
          );
          changeUnfinished(slot, { alt });
        }}
      />
      <ConfirmSheet
        visible={confirming}
        destructive
        title={t.photos.discardTitle}
        text={t.photos.discardText}
        confirmLabel={t.photos.discardPhoto}
        onCancel={() => setConfirming(false)}
        onConfirm={() => {
          removeUnfinished(slot);
          onClose();
        }}
      />
    </ModalScreen>
  );
}

const styles = StyleSheet.create({
  preview: { width: "60%", alignSelf: "center" },
});
