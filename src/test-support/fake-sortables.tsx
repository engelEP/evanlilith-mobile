import type { ReactElement, ReactNode } from "react";
import { View } from "react-native";

interface FakeGridProps<T> {
  data: T[];
  keyExtractor: (item: T) => string;
  renderItem: (info: { item: T; index: number }) => ReactElement;
  onDragEnd: (result: { fromIndex: number; toIndex: number }) => void;
}

/** The rows without gestures, which need the layout of a phone. */
function Grid<T>({
  data,
  keyExtractor,
  renderItem,
  onDragEnd,
}: FakeGridProps<T>) {
  const drag = { onDragEnd };
  return (
    <View testID="sortable-rows" {...drag}>
      {data.map((item, index) => (
        <View key={keyExtractor(item)}>{renderItem({ item, index })}</View>
      ))}
    </View>
  );
}

const Handle = ({ children }: { children: ReactNode }) => children;

const Sortable = { Grid, Handle };

export default Sortable;
