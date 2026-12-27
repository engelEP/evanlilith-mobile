import { Redirect } from "expo-router";
import { Plus, Trash2 } from "lucide-react-native";
import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { AppText } from "@/components/app-text";
import { BottomSheet } from "@/components/bottom-sheet";
import { Button } from "@/components/button";
import { ChoiceField } from "@/components/choice-field";
import { ConfirmSheet } from "@/components/confirm-sheet";
import { DrawnNail } from "@/components/drawn-nail";
import { EmptyState } from "@/components/empty-state";
import { IconButton } from "@/components/icon-button";
import { LocalizedField } from "@/components/localized-field";
import { useMessage } from "@/components/message-provider";
import { NailFrame } from "@/components/nail-frame";
import { Notice } from "@/components/notice";
import { OrbitBack, OrbitFront } from "@/components/orbit";
import { OrderList } from "@/components/order-list";
import { PhotoFrame } from "@/components/photo-frame";
import { PublishedMoment } from "@/components/published-moment";
import { Screen } from "@/components/screen";
import { Skeleton } from "@/components/skeleton";
import { StatusPill } from "@/components/status-pill";
import { SwitchField } from "@/components/switch-field";
import { TextField } from "@/components/text-field";
import { ROUTES } from "@/constants/routes";
import { LANGUAGE_PREFERENCES } from "@/i18n/language";
import { useI18n } from "@/i18n/provider";
import { spacing } from "@/theme/tokens";

const emblem: number = require("../../../assets/images/emblem.png");

type Row = "first" | "second" | "third";

/** Every shared component, to check them in both languages and at 200%. */
export default function ComponentGallery() {
  if (!__DEV__) return <Redirect href={ROUTES.products} />;
  return <Gallery />;
}

function Gallery() {
  const { t, preference, setPreference, formatPrice, formatDate } = useI18n();
  const { showMessage } = useMessage();
  const [text, setText] = useState("");
  const [localized, setLocalized] = useState({ es: "", en: "" });
  const [on, setOn] = useState(false);
  const [rows, setRows] = useState<Row[]>(["first", "second", "third"]);
  const [open, setOpen] = useState<"sheet" | "confirm" | null>(null);
  const [moment, setMoment] = useState(0);
  const [ordering, setOrdering] = useState(false);
  const names = { system: t.dev.system, ...t.common.languages };
  const close = () => setOpen(null);

  // A list of its own cannot go inside a scrolling screen.
  if (ordering) {
    return (
      <Screen
        footer={
          <Button label={t.common.close} onPress={() => setOrdering(false)} />
        }
      >
        <OrderList
          items={rows}
          keyOf={(row) => row}
          nameOf={(row) => t.dev[row]}
          renderItem={(row) => <AppText>{t.dev[row]}</AppText>}
          onChange={setRows}
        />
      </Screen>
    );
  }

  return (
    <Screen scroll footer={<Button label={t.dev.primary} onPress={() => {}} />}>
      <AppText variant="screenTitle">{t.dev.title}</AppText>
      <ChoiceField
        label={t.dev.language}
        options={LANGUAGE_PREFERENCES.map((id) => ({ id, label: names[id] }))}
        value={preference}
        onChange={setPreference}
      />
      <AppText variant="sectionTitle">{t.dev.sample}</AppText>
      <AppText variant="cardTitle">{t.dev.sample}</AppText>
      <AppText>{formatPrice({ amount: "1234.50", currency: "USD" })}</AppText>
      <AppText variant="help">{formatDate(new Date())}</AppText>

      <Button
        label={t.dev.secondary}
        variant="secondary"
        icon={Plus}
        onPress={() => {}}
      />
      <Button label={t.dev.text} variant="text" onPress={() => {}} />
      <Button
        label={t.dev.destructive}
        variant="destructive"
        onPress={() => {}}
      />
      <Button label={t.common.save} loading onPress={() => {}} />
      <IconButton icon={Trash2} label={t.common.delete} onPress={() => {}} />

      <TextField
        label={t.dev.field}
        help={t.dev.help}
        maxLength={20}
        value={text}
        onChangeText={setText}
        error={text ? undefined : t.errors.fields.REQUIRED}
      />
      <LocalizedField
        label={t.dev.field}
        value={localized}
        onChange={setLocalized}
        multiline
      />
      <SwitchField
        label={t.dev.switchLabel}
        help={t.dev.help}
        value={on}
        onValueChange={setOn}
      />
      <View style={styles.row}>
        <StatusPill tone="neutral" label={t.dev.neutral} />
        <StatusPill tone="success" label={t.dev.success} />
        <StatusPill tone="outline" label={t.dev.outline} />
      </View>
      <Notice
        tone="danger"
        title={t.dev.notice}
        text={t.errors.codes.NETWORK}
        action={{ label: t.common.retry, onPress: () => {} }}
      />
      <Notice tone="info" title={t.dev.notice} />
      <Notice tone="success" title={t.dev.notice} />
      <EmptyState
        text={t.dev.empty}
        action={{ label: t.dev.primary, onPress: () => {} }}
      />
      <Skeleton height={spacing.xxxl} announce />

      <View style={styles.row}>
        <PhotoFrame source={emblem} alt={t.dev.sample} style={styles.photo} />
        <PhotoFrame source={null} decorative style={styles.photo} />
      </View>
      <NailFrame width={200}>
        <PhotoFrame source={emblem} decorative aspectRatio={7 / 10} />
      </NailFrame>
      <View style={styles.row}>
        <DrawnNail design="butterfly" width={96} />
        <DrawnNail design="lily" width={96} />
        <DrawnNail design="tulip" width={96} />
      </View>
      <View style={styles.orbit}>
        <OrbitBack />
        <OrbitFront />
      </View>
      <PublishedMoment key={moment} source={emblem} alt={t.dev.sample} />
      <Button
        label={t.dev.moment}
        variant="secondary"
        onPress={() => setMoment(moment + 1)}
      />

      <Button
        label={t.dev.sheet}
        variant="secondary"
        onPress={() => setOpen("sheet")}
      />
      <Button
        label={t.dev.confirm}
        variant="secondary"
        onPress={() => setOpen("confirm")}
      />
      <Button
        label={t.dev.message}
        variant="secondary"
        onPress={() => showMessage(t.dev.sample)}
      />
      <Button
        label={t.dev.order}
        variant="text"
        onPress={() => setOrdering(true)}
      />

      <BottomSheet
        visible={open === "sheet"}
        onClose={close}
        title={t.dev.sheet}
      >
        <TextField label={t.dev.field} value={text} onChangeText={setText} />
      </BottomSheet>
      <ConfirmSheet
        visible={open === "confirm"}
        title={t.dev.confirm}
        text={t.dev.sample}
        confirmLabel={t.common.delete}
        destructive
        onConfirm={close}
        onCancel={close}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", flexWrap: "wrap", gap: spacing.s },
  photo: { width: 120 },
  orbit: { width: "100%", aspectRatio: 616 / 540 },
});
