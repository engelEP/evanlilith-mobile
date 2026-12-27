import { Notice } from "@/components/notice";
import { errorText } from "@/i18n/error-text";
import { useI18n } from "@/i18n/provider";

export interface LoadNoticeProps {
  error: unknown;
  /** Whether the last loaded data is on screen. */
  hasData: boolean;
  onRetry: () => void;
  retrying?: boolean;
}

/** Why the data of a screen could not be loaded, or nothing without an error. */
export function LoadNotice({
  error,
  hasData,
  onRetry,
  retrying,
}: LoadNoticeProps) {
  const { t } = useI18n();
  if (!error) return null;
  return (
    <Notice
      tone={hasData ? "info" : "danger"}
      title={hasData ? t.common.savedCopy : t.common.loadFailed}
      text={errorText(t, error)}
      action={{ label: t.common.retry, onPress: onRetry, loading: retrying }}
    />
  );
}
