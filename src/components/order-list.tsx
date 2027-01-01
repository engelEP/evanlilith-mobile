import type { ReactElement } from "react";
import { StyleSheet } from "react-native";
import Animated, { useAnimatedRef } from "react-native-reanimated";

import {
  SortableRows,
  type SortableRowsProps,
} from "@/components/sortable-rows";

export interface OrderListProps<T> extends Omit<
  SortableRowsProps<T>,
  "scrollRef"
> {
  header?: ReactElement;
  footer?: ReactElement;
}

/** Sortable rows that fill the screen and scroll on their own. */
export function OrderList<T>({ header, footer, ...rows }: OrderListProps<T>) {
  const scrollRef = useAnimatedRef<Animated.ScrollView>();
  return (
    <Animated.ScrollView
      ref={scrollRef}
      keyboardShouldPersistTaps="handled"
      style={styles.list}
    >
      {header}
      <SortableRows {...rows} scrollRef={scrollRef} />
      {footer}
    </Animated.ScrollView>
  );
}

const styles = StyleSheet.create({ list: { flex: 1 } });
