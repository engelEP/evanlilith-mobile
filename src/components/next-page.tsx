import { ActivityIndicator, StyleSheet, View } from "react-native";

import { Button } from "@/components/button";
import { useI18n } from "@/i18n/provider";
import { colors, spacing } from "@/theme/tokens";

export interface NextPageProps {
  loading: boolean;
  /** The page could not be loaded: it waits for the person. */
  failed: boolean;
  onRetry: () => void;
}

/** The end of a list that loads more as it is scrolled. */
export function NextPage({ loading, failed, onRetry }: NextPageProps) {
  const { t } = useI18n();
  if (!loading && !failed) return null;
  return (
    <View style={styles.end}>
      {loading ? (
        <ActivityIndicator
          color={colors.violet}
          accessibilityLabel={t.common.loading}
        />
      ) : (
        <Button
          variant="text"
          label={`${t.common.loadFailed}. ${t.common.retry}`}
          onPress={onRetry}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  end: { padding: spacing.l, alignItems: "center" },
});
