import { useState, type ReactNode, type Ref } from "react";
import { RefreshControl, StyleSheet, View } from "react-native";
import {
  KeyboardAvoidingView,
  KeyboardAwareScrollView,
  KeyboardStickyView,
  type KeyboardAwareScrollViewRef,
} from "react-native-keyboard-controller";
import {
  SafeAreaView,
  useSafeAreaInsets,
  type Edge,
} from "react-native-safe-area-context";

import { colors, SCREEN_MARGIN, spacing } from "@/theme/tokens";

export type ScreenScrollRef = KeyboardAwareScrollViewRef;

export interface ScreenProps {
  children: ReactNode;
  /** Leave off for a screen whose content is its own list. */
  scroll?: boolean;
  /** To take the screen to a field, only with `scroll`. */
  scrollRef?: Ref<ScreenScrollRef>;
  /** Stays at the bottom, above the keyboard. */
  footer?: ReactNode;
  /** Pull to refresh, only with `scroll`. */
  refreshing?: boolean;
  onRefresh?: () => void;
  /** Leave `top` out under a navigation header. */
  edges?: readonly Edge[];
}

const ALL_EDGES: readonly Edge[] = ["top", "left", "right", "bottom"];

export function Screen({
  children,
  scroll = false,
  scrollRef,
  footer,
  refreshing = false,
  onRefresh,
  edges = ALL_EDGES,
}: ScreenProps) {
  const insets = useSafeAreaInsets();
  const [footerHeight, setFooterHeight] = useState(0);
  const bottomInset = edges.includes("bottom") ? insets.bottom : 0;
  const footerView = footer && (
    <View
      style={styles.footer}
      onLayout={(event) => setFooterHeight(event.nativeEvent.layout.height)}
    >
      {footer}
    </View>
  );

  return (
    <SafeAreaView edges={edges} style={styles.screen}>
      {scroll ? (
        <>
          <KeyboardAwareScrollView
            ref={scrollRef}
            style={styles.screen}
            contentContainerStyle={styles.content}
            bottomOffset={footerHeight + spacing.l}
            keyboardShouldPersistTaps="handled"
            refreshControl={
              onRefresh && (
                <RefreshControl
                  refreshing={refreshing}
                  onRefresh={onRefresh}
                  colors={[colors.violet]}
                />
              )
            }
          >
            {children}
          </KeyboardAwareScrollView>
          {footerView && (
            <KeyboardStickyView offset={{ opened: bottomInset }}>
              {footerView}
            </KeyboardStickyView>
          )}
        </>
      ) : (
        <KeyboardAvoidingView
          behavior="padding"
          automaticOffset
          style={styles.screen}
        >
          <View style={[styles.screen, styles.fixed]}>{children}</View>
          {footerView}
        </KeyboardAvoidingView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.white },
  content: { padding: SCREEN_MARGIN, gap: spacing.l },
  fixed: {
    paddingTop: SCREEN_MARGIN,
    paddingHorizontal: SCREEN_MARGIN,
    gap: spacing.l,
  },
  footer: {
    paddingHorizontal: SCREEN_MARGIN,
    paddingVertical: spacing.m,
    gap: spacing.s,
    backgroundColor: colors.white,
  },
});
