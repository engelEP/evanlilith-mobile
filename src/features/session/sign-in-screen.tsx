import { Eye, EyeOff } from "lucide-react-native";
import { useRef, useState } from "react";
import { StyleSheet, View } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { SafeAreaView } from "react-native-safe-area-context";

import { AppText } from "@/components/app-text";
import { Button } from "@/components/button";
import { Notice } from "@/components/notice";
import { TextField, type TextFieldRef } from "@/components/text-field";
import { ERROR_CODES, FIELD_CODES } from "@/contracts/admin-v1";
import { errorCodeOf } from "@/api/errors";
import { useSession } from "@/features/session/session-provider";
import { SignInLogo } from "@/features/session/sign-in-logo";
import { errorText, fieldErrorText } from "@/i18n/error-text";
import { useI18n } from "@/i18n/provider";
import {
  colors,
  radius,
  SCREEN_MARGIN,
  spacing,
  TOUCH_TARGET,
} from "@/theme/tokens";

/** Room under the focused input, so that the button shows above the keyboard. */
const KEYBOARD_OFFSET = TOUCH_TARGET * 3;

export function SignInScreen() {
  const { t } = useI18n();
  const { signIn, endedReason } = useSession();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [visible, setVisible] = useState(false);
  const [missing, setMissing] = useState({ email: false, password: false });
  const [failure, setFailure] = useState<{ error: unknown } | null>(null);
  const [sending, setSending] = useState(false);
  // State lags behind two presses in the same frame.
  const busy = useRef(false);
  const emailInput = useRef<TextFieldRef>(null);
  const passwordInput = useRef<TextFieldRef>(null);

  async function submit() {
    if (busy.current) return;
    const address = email.trim().toLowerCase();
    const empty = { email: address === "", password: password === "" };
    setMissing(empty);
    if (empty.email || empty.password) {
      (empty.email ? emailInput : passwordInput).current?.focus();
      return;
    }
    busy.current = true;
    setSending(true);
    setFailure(null);
    try {
      await signIn(address, password);
      setPassword("");
    } catch (error) {
      setFailure({ error });
    } finally {
      busy.current = false;
      setSending(false);
    }
  }

  const required = fieldErrorText(t, FIELD_CODES.required);
  // A refusal of this attempt already says it.
  const showEnded =
    endedReason !== undefined &&
    !(failure && errorCodeOf(failure.error) === ERROR_CODES.forbidden);

  return (
    <SafeAreaView style={styles.screen}>
      <KeyboardAwareScrollView
        style={styles.screen}
        contentContainerStyle={styles.content}
        bottomOffset={KEYBOARD_OFFSET}
        keyboardShouldPersistTaps="handled"
      >
        <SignInLogo />
        {showEnded && (
          <Notice
            tone="info"
            title={
              endedReason === "expired"
                ? t.session.expiredTitle
                : t.session.forbiddenTitle
            }
            text={
              endedReason === "expired"
                ? t.session.expiredText
                : t.session.forbiddenText
            }
          />
        )}
        <View style={styles.card}>
          <AppText variant="screenTitle">{t.session.title}</AppText>
          <TextField
            ref={emailInput}
            label={t.session.email}
            value={email}
            onChangeText={(text) => {
              setEmail(text);
              setMissing((current) => ({ ...current, email: false }));
            }}
            error={missing.email ? required : undefined}
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="email"
            textContentType="emailAddress"
            inputMode="email"
            returnKeyType="next"
            submitBehavior="submit"
            onSubmitEditing={() => passwordInput.current?.focus()}
          />
          <View>
            <TextField
              ref={passwordInput}
              label={t.session.password}
              value={password}
              onChangeText={(text) => {
                setPassword(text);
                setMissing((current) => ({ ...current, password: false }));
              }}
              error={missing.password ? required : undefined}
              secureTextEntry={!visible}
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="current-password"
              textContentType="password"
              returnKeyType="done"
              onSubmitEditing={() => void submit()}
            />
            <View style={styles.reveal}>
              <Button
                variant="text"
                icon={visible ? EyeOff : Eye}
                label={
                  visible ? t.session.hidePassword : t.session.showPassword
                }
                onPress={() => setVisible(!visible)}
              />
            </View>
          </View>
          {failure && (
            <Notice
              tone="danger"
              title={t.session.failed}
              text={errorText(t, failure.error)}
            />
          )}
          <Button
            label={t.session.signIn}
            loading={sending}
            onPress={() => void submit()}
          />
        </View>
      </KeyboardAwareScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.lavender },
  content: {
    flexGrow: 1,
    justifyContent: "center",
    padding: SCREEN_MARGIN,
    gap: spacing.l,
  },
  card: {
    padding: spacing.l,
    gap: spacing.l,
    borderRadius: radius.card,
    backgroundColor: colors.white,
  },
  reveal: { alignSelf: "flex-end" },
});
