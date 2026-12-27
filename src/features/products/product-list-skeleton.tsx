import { StyleSheet, View } from "react-native";

import { Skeleton } from "@/components/skeleton";
import { spacing } from "@/theme/tokens";

const ROWS = [0, 1, 2, 3];
const PHOTO_WIDTH = 80;
const LINE_HEIGHT = 20;

export function ProductListSkeleton() {
  return (
    <View style={styles.list}>
      {ROWS.map((row) => (
        <View key={row} style={styles.row}>
          <View style={styles.photo}>
            <Skeleton aspectRatio={4 / 5} announce={row === 0} />
          </View>
          <View style={styles.texts}>
            <Skeleton height={LINE_HEIGHT} width="70%" />
            <Skeleton height={LINE_HEIGHT} width="40%" />
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: spacing.l },
  row: { flexDirection: "row", alignItems: "center", gap: spacing.m },
  photo: { width: PHOTO_WIDTH },
  texts: { flex: 1, gap: spacing.s },
});
