import { AppText } from "@/components/app-text";
import { BottomSheet } from "@/components/bottom-sheet";
import { Button } from "@/components/button";
import { useI18n } from "@/i18n/provider";

export interface ConfirmSheetProps {
  visible: boolean;
  title: string;
  text: string;
  confirmLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
  destructive?: boolean;
  /** While it runs the sheet cannot be closed. */
  loading?: boolean;
}

export function ConfirmSheet({
  visible,
  title,
  text,
  confirmLabel,
  onConfirm,
  onCancel,
  destructive = false,
  loading = false,
}: ConfirmSheetProps) {
  const { t } = useI18n();
  return (
    <BottomSheet
      visible={visible}
      title={title}
      onClose={() => {
        if (!loading) onCancel();
      }}
    >
      <AppText>{text}</AppText>
      <Button
        label={confirmLabel}
        variant={destructive ? "destructive" : "primary"}
        filled={destructive}
        loading={loading}
        onPress={onConfirm}
      />
      <Button
        label={t.common.cancel}
        variant="text"
        disabled={loading}
        onPress={onCancel}
      />
    </BottomSheet>
  );
}
