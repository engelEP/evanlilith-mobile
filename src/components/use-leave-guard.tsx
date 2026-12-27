import { usePreventRemove } from "expo-router";
import { useState, type ReactElement } from "react";

import { ConfirmSheet } from "@/components/confirm-sheet";
import { useI18n } from "@/i18n/provider";

interface LeaveGuardOptions {
  /** Whether there are changes that leaving would discard. */
  active: boolean;
  /** Before leaving, to delete the draft. */
  onDiscard: () => void;
}

interface LeaveGuard {
  /** The question. Render it once in the screen. */
  sheet: ReactElement;
  /** Call it right before navigating away after a save. */
  allowLeave: () => void;
}

/** Asks before leaving a form with changes, also with the Android back button. */
export function useLeaveGuard({
  active,
  onDiscard,
}: LeaveGuardOptions): LeaveGuard {
  const { t } = useI18n();
  const [leaving, setLeaving] = useState(false);
  const [leave, setLeave] = useState<(() => void) | null>(null);

  const allowLeave = usePreventRemove(active && !leaving, ({ repeat }) =>
    setLeave(() => repeat),
  );

  return {
    allowLeave,
    sheet: (
      <ConfirmSheet
        visible={leave !== null}
        title={t.common.leaveTitle}
        text={t.common.leaveText}
        confirmLabel={t.common.discard}
        destructive
        onCancel={() => setLeave(null)}
        onConfirm={() => {
          onDiscard();
          setLeaving(true);
          setLeave(null);
          leave?.();
        }}
      />
    ),
  };
}
