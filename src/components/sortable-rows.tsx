import * as Haptics from "expo-haptics";
import type { ReactNode } from "react";
import { AccessibilityInfo, StyleSheet, View } from "react-native";
import type Animated from "react-native-reanimated";
import type { AnimatedRef } from "react-native-reanimated";
import Sortable from "react-native-sortables";

import { DragHandle } from "@/components/drag-handle";
import { move } from "@/components/move";
import { fill } from "@/i18n/fill";
import { useI18n } from "@/i18n/provider";
import {
  borderWidth,
  colors,
  durations,
  spacing,
  TOUCH_TARGET,
} from "@/theme/tokens";

const LIFTED_SCALE = 1.02;

export interface SortableRowsProps<T> {
  items: readonly T[];
  keyOf: (item: T) => string;
  /** Said by TalkBack on the handle and after a move. */
  nameOf: (item: T) => string;
  renderItem: (item: T) => ReactNode;
  onChange: (items: T[]) => void;
  disabled?: boolean;
  /** The list around it, to scroll when a row is dragged to its edge. */
  scrollRef?: AnimatedRef<Animated.ScrollView>;
}

/** Rows in an order that is changed by dragging their handle. */
export function SortableRows<T>({
  items,
  keyOf,
  nameOf,
  renderItem,
  onChange,
  disabled = false,
  scrollRef,
}: SortableRowsProps<T>) {
  const { t } = useI18n();

  function reorder(from: number, to: number) {
    const item = items[from];
    if (item === undefined || from === to) return;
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
    <Sortable.Grid
      columns={1}
      data={[...items]}
      keyExtractor={keyOf}
      customHandle
      sortEnabled={!disabled}
      overDrag="vertical"
      dragActivationDelay={0}
      // Picking up takes a couple of frames: a quick finger must not lose it.
      dragActivationFailOffset={TOUCH_TARGET}
      activationAnimationDuration={durations.press}
      dropAnimationDuration={durations.reorder}
      activeItemScale={LIFTED_SCALE}
      activeItemShadowOpacity={0}
      inactiveItemOpacity={1}
      scrollableRef={scrollRef}
      autoScrollEnabled={scrollRef !== undefined}
      onDragEnd={({ fromIndex, toIndex }) => reorder(fromIndex, toIndex)}
      renderItem={({ item, index }) => (
        <View style={styles.row}>
          <View style={styles.content}>{renderItem(item)}</View>
          <DragHandle
            name={nameOf(item)}
            index={index}
            total={items.length}
            disabled={disabled}
            onMove={(to) => reorder(index, to)}
          />
        </View>
      )}
    />
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.s,
    paddingVertical: spacing.s,
    borderBottomWidth: borderWidth.thin,
    borderBottomColor: colors.border,
    // Covers the rows that it is dragged over.
    backgroundColor: colors.white,
  },
  content: { flex: 1 },
});
