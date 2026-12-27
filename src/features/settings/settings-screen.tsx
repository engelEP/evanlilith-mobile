import Constants from "expo-constants";
import * as WebBrowser from "expo-web-browser";
import { ExternalLink, LogOut } from "lucide-react-native";
import { useState } from "react";

import { AppText } from "@/components/app-text";
import { Button } from "@/components/button";
import { ChoiceField } from "@/components/choice-field";
import { ConfirmSheet } from "@/components/confirm-sheet";
import { Notice } from "@/components/notice";
import { Screen } from "@/components/screen";
import { ScreenHeader } from "@/components/screen-header";
import { useSession } from "@/features/session/session-provider";
import { websiteUrl } from "@/lib/website-url";
import { errorText } from "@/i18n/error-text";
import { fill } from "@/i18n/fill";
import { LANGUAGE_PREFERENCES } from "@/i18n/language";
import { useI18n } from "@/i18n/provider";

const EDGES = ["top", "left", "right"] as const;

export function SettingsScreen() {
  const { t, preference, setPreference } = useI18n();
  const { signOut } = useSession();
  const [confirming, setConfirming] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [failure, setFailure] = useState<{
    title: string;
    error: unknown;
  } | null>(null);
  const version = Constants.expoConfig?.version;

  const options = LANGUAGE_PREFERENCES.map((id) => ({
    id,
    label: id === "system" ? t.settings.systemLanguage : t.common.languages[id],
  }));

  async function openWebsite() {
    setFailure(null);
    try {
      await WebBrowser.openBrowserAsync(websiteUrl());
    } catch (error) {
      setFailure({ title: t.settings.websiteFailed, error });
    }
  }

  async function leave() {
    setLeaving(true);
    try {
      await signOut();
    } finally {
      // Normally the screen is already gone.
      setLeaving(false);
      setConfirming(false);
    }
  }

  return (
    <Screen scroll edges={EDGES}>
      <ScreenHeader title={t.settings.title} />
      <ChoiceField
        label={t.settings.language}
        help={t.settings.languageHelp}
        options={options}
        value={preference}
        onChange={setPreference}
        layout="column"
      />
      <Button
        variant="secondary"
        icon={ExternalLink}
        label={t.settings.openWebsite}
        onPress={() => void openWebsite()}
      />
      {failure && (
        <Notice
          tone="danger"
          title={failure.title}
          text={errorText(t, failure.error)}
        />
      )}
      <Button
        variant="destructive"
        icon={LogOut}
        label={t.settings.signOut}
        onPress={() => setConfirming(true)}
      />
      {version !== undefined && (
        <AppText variant="help" color="mauveGray">
          {fill(t.settings.version, { version })}
        </AppText>
      )}
      <ConfirmSheet
        visible={confirming}
        title={t.settings.signOutTitle}
        text={t.settings.signOutText}
        confirmLabel={t.settings.signOutConfirm}
        destructive
        loading={leaving}
        onConfirm={() => void leave()}
        onCancel={() => setConfirming(false)}
      />
    </Screen>
  );
}
