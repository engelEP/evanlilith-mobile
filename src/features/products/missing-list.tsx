import { StyleSheet, View } from "react-native";

import { AppText } from "@/components/app-text";
import { Button } from "@/components/button";
import {
  FIELD_PATHS,
  type FieldErrors,
  type FieldPath,
} from "@/features/products/product-form";
import { useI18n } from "@/i18n/provider";
import { colors, radius, spacing } from "@/theme/tokens";

interface MissingListProps {
  fields: FieldErrors;
  /** After a save was refused. */
  refused: boolean;
  onSelect: (path: FieldPath) => void;
}

/** What is left to fill. Each line takes to its field. */
export function MissingList({ fields, refused, onSelect }: MissingListProps) {
  const { t } = useI18n();
  const paths = FIELD_PATHS.filter((path) => fields[path] !== undefined);
  if (paths.length === 0) return null;
  return (
    <View style={[styles.list, refused ? styles.refused : styles.quiet]}>
      <AppText
        variant="label"
        color={refused ? "danger" : "ink"}
        accessibilityLiveRegion={refused ? "polite" : "none"}
      >
        {refused ? t.products.fixTitle : t.products.missingTitle}
      </AppText>
      {paths.map((path) => (
        <View key={path} style={styles.item}>
          <Button
            variant="text"
            label={t.products.fields[path]}
            onPress={() => onSelect(path)}
          />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { padding: spacing.l, borderRadius: radius.input },
  quiet: { backgroundColor: colors.mist },
  refused: { backgroundColor: colors.dangerSoft },
  item: { alignSelf: "flex-start" },
});
