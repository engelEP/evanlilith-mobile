import { useEffect } from "react";
import { AccessibilityInfo, StyleSheet, View } from "react-native";

import { AppText } from "@/components/app-text";
import { Button } from "@/components/button";
import { colors, radius, spacing, type ColorToken } from "@/theme/tokens";

export type NoticeTone = "danger" | "info" | "success";

export interface NoticeProps {
  tone: NoticeTone;
  title: string;
  text?: string;
  action?: { label: string; onPress: () => void; loading?: boolean };
}

const titleColors: Record<NoticeTone, ColorToken> = {
  danger: "danger",
  info: "ink",
  success: "success",
};

export function Notice({ tone, title, text, action }: NoticeProps) {
  useEffect(() => {
    AccessibilityInfo.announceForAccessibility(
      text === undefined ? title : `${title}. ${text}`,
    );
  }, [title, text]);

  return (
    <View style={[styles.notice, styles[tone]]}>
      <AppText variant="label" color={titleColors[tone]}>
        {title}
      </AppText>
      {text !== undefined && <AppText>{text}</AppText>}
      {action && (
        <View style={styles.action}>
          <Button
            variant="secondary"
            label={action.label}
            loading={action.loading}
            onPress={action.onPress}
          />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  notice: { gap: spacing.xs, padding: spacing.l, borderRadius: radius.input },
  danger: { backgroundColor: colors.dangerSoft },
  info: { backgroundColor: colors.mist },
  success: { backgroundColor: colors.successSoft },
  action: { alignSelf: "flex-start", marginTop: spacing.s },
});
