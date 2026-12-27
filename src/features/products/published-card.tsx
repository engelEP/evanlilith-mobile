import { openBrowserAsync } from "expo-web-browser";
import { StyleSheet, View } from "react-native";

import { AppText } from "@/components/app-text";
import { Button } from "@/components/button";
import { PublishedMoment } from "@/components/published-moment";
import type { ImageResponse } from "@/contracts/admin-v1";
import { websiteUrl } from "@/lib/website-url";
import { useI18n } from "@/i18n/provider";
import { spacing } from "@/theme/tokens";

export function PublishedCard({ image }: { image: ImageResponse | null }) {
  const { t, locale } = useI18n();
  return (
    <View style={styles.card}>
      {image && (
        <PublishedMoment
          source={{ uri: image.url }}
          alt={image.alt[locale] || image.alt.es}
        />
      )}
      <AppText
        variant="sectionTitle"
        accessibilityLiveRegion="polite"
        style={styles.text}
      >
        {t.products.published}
      </AppText>
      <AppText style={styles.text}>{t.products.publishedText}</AppText>
      <Button
        variant="secondary"
        label={t.products.viewSite}
        // Without a browser there is nothing to add.
        onPress={() =>
          void openBrowserAsync(websiteUrl()).catch(() => undefined)
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.s },
  text: { textAlign: "center" },
});
