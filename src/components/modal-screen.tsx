import { X } from "lucide-react-native";
import type { ReactNode } from "react";
import { Modal } from "react-native";

import { IconButton } from "@/components/icon-button";
import { Screen } from "@/components/screen";
import { ScreenHeader } from "@/components/screen-header";
import { useI18n } from "@/i18n/provider";

export interface ModalScreenProps {
  title: string;
  /** Also the Android back button. */
  onClose: () => void;
  /** While saving: closing would hide how it ended. */
  busy?: boolean;
  children: ReactNode;
  footer?: ReactNode;
  /** Leave off when the content is its own list. */
  scroll?: boolean;
}

/** A full screen over the form, which stays as it is underneath. */
export function ModalScreen({
  title,
  onClose,
  busy = false,
  children,
  footer,
  scroll,
}: ModalScreenProps) {
  const { t } = useI18n();
  return (
    <Modal
      visible
      animationType="slide"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={() => {
        if (!busy) onClose();
      }}
    >
      <Screen scroll={scroll} footer={footer}>
        <ScreenHeader title={title}>
          <IconButton
            icon={X}
            label={t.common.close}
            disabled={busy}
            onPress={onClose}
          />
        </ScreenHeader>
        {children}
      </Screen>
    </Modal>
  );
}
