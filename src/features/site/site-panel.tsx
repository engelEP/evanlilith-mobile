import { Pencil } from "lucide-react-native";
import { StyleSheet, View } from "react-native";

import { AppText } from "@/components/app-text";
import { IconButton } from "@/components/icon-button";
import { StatusPill } from "@/components/status-pill";
import type { SettingsResponse } from "@/contracts/admin-v1";
import { CHANNELS } from "@/features/site/contact";
import type { SitePanelId } from "@/features/site/site-form";
import { fill } from "@/i18n/fill";
import { LOCALES } from "@/i18n/language";
import { useI18n } from "@/i18n/provider";
import { borderWidth, colors, radius, spacing } from "@/theme/tokens";

export interface SitePanelProps {
  panel: SitePanelId;
  settings: SettingsResponse;
  /** It has a draft, which its editor restores. */
  unsaved: boolean;
  onEdit: () => void;
}

/** What the website shows today, to read. The pencil opens its editor. */
export function SitePanel({
  panel,
  settings,
  unsaved,
  onEdit,
}: SitePanelProps) {
  const { t } = useI18n();
  const title = t.site.panels[panel];
  const rows =
    panel === "contact"
      ? CHANNELS.map((name) => {
          const value = settings.contact[name];
          return {
            label: t.site.channels[name],
            value: value && name === "whatsappNumber" ? `+${value}` : value,
          };
        })
      : LOCALES.map((locale) => ({
          label: t.common.languages[locale],
          value: settings.texts[panel][locale],
        }));

  return (
    <View style={styles.panel}>
      <View style={styles.header}>
        <AppText
          variant="cardTitle"
          accessibilityRole="header"
          style={styles.title}
        >
          {title}
        </AppText>
        <IconButton
          icon={Pencil}
          label={fill(t.site.edit, { name: title })}
          onPress={onEdit}
        />
      </View>
      {unsaved && <StatusPill tone="neutral" label={t.site.unsaved} />}
      {rows.map(({ label, value }) => (
        <View key={label} accessible>
          <AppText variant="status" color="mauveGray">
            {label}
          </AppText>
          <AppText color={value ? "ink" : "mauveGray"}>
            {value || t.site.notShown}
          </AppText>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    gap: spacing.m,
    padding: spacing.l,
    borderRadius: radius.card,
    borderWidth: borderWidth.thin,
    borderColor: colors.border,
  },
  header: { flexDirection: "row", alignItems: "center", gap: spacing.s },
  title: { flex: 1 },
});
