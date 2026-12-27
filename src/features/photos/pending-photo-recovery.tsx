import * as ImagePicker from "expo-image-picker";
import { router } from "expo-router";
import { useEffect, useEffectEvent, useRef } from "react";

import { useMessage } from "@/components/message-provider";
import { pendingPick } from "@/features/photos/pending-pick";
import { parsePhotoRoute } from "@/features/photos/photo-route";
import {
  forgetUnfinishedCache,
  removeUnusedPhotos,
} from "@/features/photos/unfinished-store";
import { keepPicked } from "@/features/photos/use-photo-source";
import { useI18n } from "@/i18n/provider";

/**
 * Android may close the app while the camera is open. Rendered once inside the
 * signed-in area: it gives that photo back to the form that asked for it.
 */
export function PendingPhotoRecovery() {
  const { t } = useI18n();
  const { showMessage } = useMessage();
  const started = useRef(false);

  const recover = useEffectEvent(async () => {
    // Before anything new is made.
    forgetUnfinishedCache();
    removeUnusedPhotos();
    const pick = pendingPick.read();
    pendingPick.remove();
    try {
      const result = await ImagePicker.getPendingResultAsync();
      if (!pick || !result) return;
      if (!("assets" in result)) {
        showMessage(t.photos.recoveryFailed);
        return;
      }
      const asset = result.assets?.[0];
      const route = parsePhotoRoute(pick.route);
      if (!asset || !route) return;
      await keepPicked(pick.slot, asset.uri);
      router.navigate(route);
      showMessage(t.photos.recovered);
    } catch {
      showMessage(t.photos.recoveryFailed);
    }
  });

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    void recover();
  }, []);

  return null;
}
