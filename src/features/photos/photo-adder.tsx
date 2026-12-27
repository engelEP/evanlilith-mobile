import { Camera, Image as ImageIcon, Images } from "lucide-react-native";
import { useState } from "react";
import { Linking, StyleSheet, View } from "react-native";

import { AppText } from "@/components/app-text";
import { BottomSheet } from "@/components/bottom-sheet";
import { Button } from "@/components/button";
import { ConfirmSheet } from "@/components/confirm-sheet";
import { Notice } from "@/components/notice";
import type { ImageResponse } from "@/contracts/admin-v1";
import { PhotoComposer } from "@/features/photos/photo-composer";
import { PhotoLibrary } from "@/features/photos/photo-library";
import {
  removeUnfinished,
  useUnfinished,
} from "@/features/photos/unfinished-store";
import { usePhotoSource } from "@/features/photos/use-photo-source";
import { useI18n } from "@/i18n/provider";
import { spacing } from "@/theme/tokens";

export interface PhotoAdderProps {
  slot: string;
  selection: "single" | "multiple";
  /** Ids the form already has. */
  excluded: readonly string[];
  /** How many more fit. With none, only an unfinished photo is offered. */
  remaining?: number;
  onAdd: (images: ImageResponse[]) => void;
  disabled?: boolean;
}

/** Every way of putting a photo in a form, and the one left unfinished. */
export function PhotoAdder({
  slot,
  selection,
  excluded,
  remaining = Number.POSITIVE_INFINITY,
  onAdd,
  disabled = false,
}: PhotoAdderProps) {
  const { t } = useI18n();
  const unfinished = useUnfinished(slot);
  const [open, setOpen] = useState<"composer" | "library" | "discard" | null>(
    null,
  );
  const { busy, problem, denied, dismissDenied, pick } = usePhotoSource(
    slot,
    () => setOpen("composer"),
  );
  const full = remaining <= 0;

  return (
    <View style={styles.adder}>
      {unfinished && open !== "composer" && (
        <>
          <Notice
            tone="info"
            title={t.photos.unfinishedTitle}
            text={t.photos.unfinishedText}
            action={
              full || disabled
                ? undefined
                : {
                    label: t.photos.resume,
                    onPress: () => setOpen("composer"),
                  }
            }
          />
          <Button
            variant="destructive"
            label={t.photos.discardPhoto}
            disabled={disabled}
            onPress={() => setOpen("discard")}
          />
        </>
      )}
      {problem && (
        <Notice
          tone="danger"
          title={t.photos.problemTitle}
          text={t.photos[problem]}
        />
      )}
      {!full && (
        <>
          {!unfinished && (
            <>
              <Button
                variant="secondary"
                icon={Camera}
                label={t.photos.take}
                loading={busy === "camera"}
                disabled={disabled || busy !== null}
                onPress={() => void pick("camera")}
              />
              <Button
                variant="secondary"
                icon={ImageIcon}
                label={t.photos.choose}
                loading={busy === "library"}
                disabled={disabled || busy !== null}
                onPress={() => void pick("library")}
              />
            </>
          )}
          <Button
            variant="text"
            icon={Images}
            label={t.photos.useUploaded}
            disabled={disabled || busy !== null}
            onPress={() => setOpen("library")}
          />
          {busy && (
            <AppText variant="help" accessibilityLiveRegion="polite">
              {t.photos.preparing}
            </AppText>
          )}
        </>
      )}

      <BottomSheet
        visible={denied !== null}
        title={t.photos.deniedTitle}
        onClose={dismissDenied}
      >
        <AppText>
          {denied?.canAskAgain === false
            ? t.photos.blockedText
            : t.photos.deniedText}
        </AppText>
        <Button label={t.photos.choose} onPress={() => void pick("library")} />
        {denied?.canAskAgain === false && (
          <Button
            variant="secondary"
            label={t.photos.openSettings}
            onPress={() => {
              dismissDenied();
              void Linking.openSettings();
            }}
          />
        )}
        <Button variant="text" label={t.common.close} onPress={dismissDenied} />
      </BottomSheet>

      <ConfirmSheet
        visible={open === "discard"}
        destructive
        title={t.photos.discardTitle}
        text={t.photos.discardText}
        confirmLabel={t.photos.discardPhoto}
        onCancel={() => setOpen(null)}
        onConfirm={() => {
          removeUnfinished(slot);
          setOpen(null);
        }}
      />
      {open === "composer" && (
        <PhotoComposer
          slot={slot}
          onClose={() => setOpen(null)}
          onDone={(image) => {
            setOpen(null);
            onAdd([image]);
          }}
        />
      )}
      {open === "library" && (
        <PhotoLibrary
          selection={selection}
          excluded={excluded}
          max={remaining}
          onClose={() => setOpen(null)}
          onConfirm={(images) => {
            setOpen(null);
            onAdd(images);
          }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  adder: { gap: spacing.s },
});
