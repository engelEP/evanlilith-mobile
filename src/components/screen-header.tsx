import { router } from "expo-router";
import { ArrowLeft } from "lucide-react-native";
import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";

import { AppText } from "@/components/app-text";
import { IconButton } from "@/components/icon-button";
import { useI18n } from "@/i18n/provider";
import { spacing, TOUCH_TARGET } from "@/theme/tokens";

export interface ScreenHeaderProps {
  title: string;
  /** For a screen opened from another one. */
  back?: boolean;
  /** At the end of the line, such as an `IconButton`. */
  children?: ReactNode;
}

export function ScreenHeader({
  title,
  back = false,
  children,
}: ScreenHeaderProps) {
  const { t } = useI18n();
  return (
    <View style={styles.header}>
      {back && (
        <View style={styles.back}>
          <IconButton
            icon={ArrowLeft}
            label={t.common.back}
            onPress={() => router.back()}
          />
        </View>
      )}
      <AppText
        variant="screenTitle"
        accessibilityRole="header"
        style={styles.title}
      >
        {title}
      </AppText>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    minHeight: TOUCH_TARGET,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.s,
  },
  // Lines the arrow up with the margin, not its touch area.
  back: { marginLeft: -spacing.m },
  title: { flex: 1 },
});
