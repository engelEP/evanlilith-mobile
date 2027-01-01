import { GripVertical } from "lucide-react-native";
import { StyleSheet, View } from "react-native";
import Sortable from "react-native-sortables";

import { fill } from "@/i18n/fill";
import { useI18n } from "@/i18n/provider";
import { colors, TOUCH_TARGET } from "@/theme/tokens";

const MOVES = { up: -1, down: 1 } as const;

type Move = keyof typeof MOVES;

const isMove = (name: string): name is Move => name in MOVES;

export interface DragHandleProps {
  /** Of the item, for TalkBack. */
  name: string;
  index: number;
  total: number;
  onMove: (to: number) => void;
  disabled: boolean;
}

/** Dragged with a finger. TalkBack offers the same as actions. */
export function DragHandle({
  name,
  index,
  total,
  onMove,
  disabled,
}: DragHandleProps) {
  const { t } = useI18n();
  const actions = [
    ...(index > 0 ? [{ name: "up", label: t.common.moveUp }] : []),
    ...(index < total - 1 ? [{ name: "down", label: t.common.moveDown }] : []),
  ];

  return (
    <Sortable.Handle mode={disabled ? "non-draggable" : "draggable"}>
      <View
        accessible
        accessibilityRole="button"
        accessibilityLabel={fill(t.common.move, { name })}
        accessibilityValue={{
          text: fill(t.common.positionOf, { position: index + 1, total }),
        }}
        accessibilityState={{ disabled }}
        accessibilityActions={disabled ? [] : actions}
        onAccessibilityAction={({ nativeEvent: { actionName } }) => {
          if (!disabled && isMove(actionName))
            onMove(index + MOVES[actionName]);
        }}
        style={[styles.handle, disabled && styles.disabled]}
      >
        <GripVertical size={24} color={colors.mauveGray} aria-hidden />
      </View>
    </Sortable.Handle>
  );
}

const styles = StyleSheet.create({
  handle: {
    minWidth: TOUCH_TARGET,
    minHeight: TOUCH_TARGET,
    alignItems: "center",
    justifyContent: "center",
  },
  disabled: { opacity: 0.3 },
});
