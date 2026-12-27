import * as Haptics from "expo-haptics";
import { ChevronDown, ChevronUp } from "lucide-react-native";
import type { ReactElement, ReactNode } from "react";
import { AccessibilityInfo, StyleSheet, View } from "react-native";
import Animated, { LinearTransition } from "react-native-reanimated";

import { IconButton } from "@/components/icon-button";
import { move } from "@/components/move";
import { fill } from "@/i18n/fill";
import { useI18n } from "@/i18n/provider";
import { borderWidth, colors, durations, spacing } from "@/theme/tokens";

export interface OrderListProps<T> {
  items: readonly T[];
  keyOf: (item: T) => string;
  /** Said by TalkBack on the buttons and after a move. */
  nameOf: (item: T) => string;
  renderItem: (item: T) => ReactNode;
  onChange: (items: T[]) => void;
  header?: ReactElement;
  footer?: ReactElement;
  disabled?: boolean;
}

export function OrderList<T>({
  items,
  keyOf,
  nameOf,
  renderItem,
  onChange,
  header,
  footer,
  disabled = false,
}: OrderListProps<T>) {
  const { t } = useI18n();

  function reorder(item: T, from: number, to: number) {
    onChange(move(items, from, to));
    AccessibilityInfo.announceForAccessibility(
      fill(t.common.position, {
        name: nameOf(item),
        position: to + 1,
        total: items.length,
      }),
    );
    // Feedback only: a phone without it loses nothing.
    Haptics.performAndroidHapticsAsync(
      Haptics.AndroidHaptics.Context_Click,
    ).catch(() => undefined);
  }

  return (
    <Animated.FlatList
      data={items}
      keyExtractor={keyOf}
      itemLayoutAnimation={LinearTransition.duration(durations.reorder)}
      ListHeaderComponent={header}
      ListFooterComponent={footer}
      keyboardShouldPersistTaps="handled"
      renderItem={({ item, index }) => (
        <View style={styles.row}>
          <View style={styles.content}>{renderItem(item)}</View>
          <View>
            <IconButton
              icon={ChevronUp}
              label={fill(t.common.moveUp, { name: nameOf(item) })}
              disabled={disabled || index === 0}
              onPress={() => reorder(item, index, index - 1)}
            />
            <IconButton
              icon={ChevronDown}
              label={fill(t.common.moveDown, { name: nameOf(item) })}
              disabled={disabled || index === items.length - 1}
              onPress={() => reorder(item, index, index + 1)}
            />
          </View>
        </View>
      )}
    />
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.m,
    paddingVertical: spacing.s,
    borderBottomWidth: borderWidth.thin,
    borderBottomColor: colors.border,
  },
  content: { flex: 1 },
});
