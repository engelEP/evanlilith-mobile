import { StyleSheet, View } from "react-native";

import { AppText } from "@/components/app-text";
import { Button } from "@/components/button";
import { DrawnNail, type DrawnNailDesign } from "@/components/drawn-nail";
import { colors, radius, spacing } from "@/theme/tokens";

export interface EmptyStateProps {
  text: string;
  action?: { label: string; onPress: () => void };
  drawing?: DrawnNailDesign;
}

const NAIL_WIDTH = 112;

export function EmptyState({
  text,
  action,
  drawing = "lily",
}: EmptyStateProps) {
  return (
    <View style={styles.state}>
      <View
        style={styles.header}
        importantForAccessibility="no-hide-descendants"
      >
        <DrawnNail design={drawing} width={NAIL_WIDTH} />
      </View>
      <AppText style={styles.text}>{text}</AppText>
      {action && <Button label={action.label} onPress={action.onPress} />}
    </View>
  );
}

const styles = StyleSheet.create({
  state: { gap: spacing.l, paddingVertical: spacing.l },
  header: {
    alignItems: "center",
    paddingVertical: spacing.xl,
    borderRadius: radius.card,
    backgroundColor: colors.lavender,
  },
  text: { textAlign: "center" },
});
