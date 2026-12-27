import { useEffect, useState, type ReactNode } from "react";
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
} from "react-native";
import { KeyboardAvoidingView } from "react-native-keyboard-controller";
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { scheduleOnRN } from "react-native-worklets";

import { AppText } from "@/components/app-text";
import { useI18n } from "@/i18n/provider";
import {
  colors,
  curves,
  durations,
  radius,
  SCREEN_MARGIN,
  spacing,
} from "@/theme/tokens";

export interface BottomSheetProps {
  visible: boolean;
  /** Called by the Android back button and by a press outside. */
  onClose: () => void;
  title?: string;
  children: ReactNode;
}

export function BottomSheet({
  visible,
  onClose,
  title,
  children,
}: BottomSheetProps) {
  const { t } = useI18n();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const reduced = useReducedMotion();
  const progress = useSharedValue(0);
  // The modal outlives `visible` while the sheet leaves.
  const [mounted, setMounted] = useState(visible);
  if (visible && !mounted) setMounted(true);

  useEffect(() => {
    const config = {
      duration: visible ? durations.sheetIn : durations.sheetOut,
      easing: Easing.bezier(...curves.drawer),
    };
    progress.set(
      withTiming(visible ? 1 : 0, config, (finished) => {
        "worklet";
        if (finished && !visible) scheduleOnRN(setMounted, false);
      }),
    );
  }, [visible, progress]);

  const backdropStyle = useAnimatedStyle(() => ({ opacity: progress.get() }));
  const sheetStyle = useAnimatedStyle(() =>
    reduced
      ? { opacity: progress.get() }
      : { transform: [{ translateY: (1 - progress.get()) * height }] },
  );

  if (!mounted) return null;

  return (
    <Modal
      transparent
      visible
      animationType="none"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onClose}
    >
      <Animated.View style={[styles.backdrop, backdropStyle]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t.common.close}
          onPress={onClose}
          style={styles.fill}
        />
      </Animated.View>
      <KeyboardAvoidingView
        behavior="padding"
        pointerEvents="box-none"
        style={styles.anchor}
      >
        <Animated.View
          accessibilityViewIsModal
          style={[
            styles.sheet,
            { paddingBottom: insets.bottom, marginTop: insets.top },
            sheetStyle,
          ]}
        >
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.content}
          >
            {title !== undefined && (
              <AppText variant="sectionTitle">{title}</AppText>
            )}
            <View style={styles.body}>{children}</View>
          </ScrollView>
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { ...StyleSheet.absoluteFill, backgroundColor: colors.scrim },
  fill: { flex: 1 },
  anchor: { flex: 1, justifyContent: "flex-end" },
  sheet: {
    flexShrink: 1,
    borderTopLeftRadius: radius.card,
    borderTopRightRadius: radius.card,
    backgroundColor: colors.white,
  },
  content: { padding: SCREEN_MARGIN, gap: spacing.l },
  body: { gap: spacing.m },
});
