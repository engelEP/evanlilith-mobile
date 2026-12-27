import {
  createContext,
  use,
  useCallback,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { AccessibilityInfo, StyleSheet, View } from "react-native";
import Animated, { FadeIn, FadeOut } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AppText } from "@/components/app-text";
import {
  colors,
  durations,
  radius,
  SCREEN_MARGIN,
  spacing,
} from "@/theme/tokens";

interface Messenger {
  showMessage: (text: string) => void;
}

const MessageContext = createContext<Messenger | null>(null);

export function MessageProvider({ children }: { children: ReactNode }) {
  const insets = useSafeAreaInsets();
  const [message, setMessage] = useState<{ id: number; text: string } | null>(
    null,
  );

  // Stable, so that it can be a dependency of an effect.
  const showMessage = useCallback((text: string) => {
    setMessage((previous) => ({ id: (previous?.id ?? 0) + 1, text }));
    AccessibilityInfo.announceForAccessibility(text);
  }, []);

  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => setMessage(null), durations.message);
    return () => clearTimeout(timer);
  }, [message]);

  return (
    <MessageContext value={{ showMessage }}>
      {children}
      <View
        pointerEvents="none"
        style={[styles.host, { top: insets.top + spacing.s }]}
      >
        {message && (
          <Animated.View
            key={message.id}
            entering={FadeIn.duration(durations.fade)}
            exiting={FadeOut.duration(durations.fade)}
            style={styles.message}
          >
            <AppText color="white">{message.text}</AppText>
          </Animated.View>
        )}
      </View>
    </MessageContext>
  );
}

export function useMessage(): Messenger {
  const value = use(MessageContext);
  if (!value) throw new Error("useMessage needs MessageProvider");
  return value;
}

const styles = StyleSheet.create({
  host: { position: "absolute", left: SCREEN_MARGIN, right: SCREEN_MARGIN },
  message: {
    paddingHorizontal: spacing.l,
    paddingVertical: spacing.m,
    borderRadius: radius.input,
    backgroundColor: colors.ink,
  },
});
