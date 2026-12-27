import { StyleSheet, View } from "react-native";

import { AppText } from "@/components/app-text";
import { PhotoFrame } from "@/components/photo-frame";
import { PressableScale } from "@/components/pressable-scale";
import { StatusPill } from "@/components/status-pill";
import type { ProductResponse } from "@/contracts/admin-v1";
import { STATUS_TONES } from "@/features/products/product-status";
import { useI18n } from "@/i18n/provider";
import { borderWidth, colors, spacing } from "@/theme/tokens";

const PHOTO_WIDTH = 80;

/** Photo, name, price and status. Also the content of a row being ordered. */
export function ProductSummary({ product }: { product: ProductResponse }) {
  const { t, formatPrice } = useI18n();
  return (
    <View style={styles.row}>
      <PhotoFrame
        source={product.image ? { uri: product.image.thumbnailUrl } : null}
        decorative
        rounded="input"
        recyclingKey={product.id}
        style={styles.photo}
      />
      <View style={styles.texts}>
        <AppText variant="cardTitle" color={product.name.es ? "ink" : "danger"}>
          {product.name.es || t.products.noName}
        </AppText>
        {product.price && <AppText>{formatPrice(product.price)}</AppText>}
        <StatusPill
          label={t.products.status[product.status]}
          tone={STATUS_TONES[product.status]}
        />
        {!product.featured && (
          <AppText variant="help" color="mauveGray">
            {t.products.notFeatured}
          </AppText>
        )}
      </View>
    </View>
  );
}

export function ProductRow({
  product,
  onPress,
}: {
  product: ProductResponse;
  onPress: () => void;
}) {
  const { t, formatPrice } = useI18n();
  const label = [
    product.name.es || t.products.noName,
    product.price && formatPrice(product.price),
    t.products.status[product.status],
    !product.featured && t.products.notFeatured,
  ]
    .filter(Boolean)
    .join(", ");
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={styles.pressable}
    >
      <ProductSummary product={product} />
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  pressable: {
    paddingVertical: spacing.m,
    borderBottomWidth: borderWidth.thin,
    borderBottomColor: colors.border,
  },
  row: { flexDirection: "row", alignItems: "center", gap: spacing.m },
  photo: { width: PHOTO_WIDTH },
  texts: { flex: 1, gap: spacing.xs },
});
