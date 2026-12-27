import { useEffect } from "react";
import { StyleSheet, View } from "react-native";

import { AppText } from "@/components/app-text";
import { LoadNotice } from "@/components/load-notice";
import { Notice } from "@/components/notice";
import { Screen } from "@/components/screen";
import { ScreenHeader } from "@/components/screen-header";
import { StatusPill } from "@/components/status-pill";
import { useLeaveGuard } from "@/components/use-leave-guard";
import { FIELD_CODES, type ProductResponse } from "@/contracts/admin-v1";
import { MissingList } from "@/features/products/missing-list";
import {
  MainActions,
  StatusActions,
} from "@/features/products/product-actions";
import { ProductFields } from "@/features/products/product-fields";
import {
  FIELD_PATHS,
  missingToPublish,
  toFieldErrors,
} from "@/features/products/product-form";
import { STATUS, STATUS_TONES } from "@/features/products/product-status";
import { PublishedCard } from "@/features/products/published-card";
import { SaveNotice } from "@/features/products/save-notice";
import { useFieldFocus } from "@/features/products/use-field-focus";
import { useProductForm } from "@/features/products/use-product-form";
import { useProductSave } from "@/features/products/use-product-save";
import { useI18n } from "@/i18n/provider";
import { spacing } from "@/theme/tokens";

interface ProductEditorProps {
  /** `undefined` for one that does not exist yet. */
  product?: ProductResponse;
  /** For a new one: whether there is room on the home page. */
  startsFeatured?: boolean;
  loadError?: unknown;
  reload: () => Promise<unknown>;
  onGone: () => void;
}

export function ProductEditor({
  product,
  startsFeatured = false,
  loadError,
  reload,
  onGone,
}: ProductEditorProps) {
  const { t } = useI18n();
  const { form, values, baseline, draft, key, dirty, accept, discard } =
    useProductForm(product, startsFeatured);
  const guard = useLeaveGuard({ active: dirty, onDiscard: draft.clear });

  const save = useProductSave({
    product,
    form,
    baseline,
    onSaved: accept,
    onGone,
    onInvalid: (errors) =>
      focus.goToLater(FIELD_PATHS.find((path) => errors[path]) ?? null),
    reload,
    clearDraft: draft.clear,
    allowLeave: guard.allowLeave,
  });
  const { errors, saving, published } = save;
  const focus = useFieldFocus(
    saving !== null,
    FIELD_PATHS.find((path) => errors[path]) ?? null,
  );
  const { scroll } = focus;

  useEffect(() => {
    if (published) scroll.current?.scrollTo({ y: 0 });
  }, [published, scroll]);

  const status = product?.status;
  const missing = toFieldErrors(missingToPublish(values));
  if (!values.categoryId) missing.categoryId = FIELD_CODES.required;
  const refused = Object.keys(errors).length > 0;
  // A published product is complete until something is taken out.
  const listed =
    status !== STATUS.published || refused || Object.keys(missing).length > 0;

  return (
    <Screen
      scroll
      scrollRef={scroll}
      footer={
        <>
          <SaveNotice failure={save.failure} />
          <MainActions
            status={status}
            saving={saving}
            onAction={(action) => void save.run(action)}
          />
        </>
      }
    >
      <ScreenHeader
        title={product ? t.products.product : t.products.newProduct}
        back
      />
      {published && <PublishedCard image={values.image} />}
      <LoadNotice
        error={loadError}
        hasData={product !== undefined}
        onRetry={() => void reload()}
      />
      {draft.restored && dirty && (
        <Notice
          tone="info"
          title={t.products.restored}
          action={{
            label: t.common.discard,
            onPress: () => {
              discard();
              save.clearErrors(...FIELD_PATHS);
            },
          }}
        />
      )}
      {status && (
        <View style={styles.status}>
          <AppText variant="label">{t.products.statusLabel}</AppText>
          <StatusPill
            label={t.products.status[status]}
            tone={STATUS_TONES[status]}
          />
        </View>
      )}
      <ProductFields
        form={form}
        values={values}
        errors={errors}
        clearErrors={save.clearErrors}
        disabled={saving !== null}
        slot={key}
        removablePhoto={status !== STATUS.published}
        inputs={focus.inputs}
        onPlace={focus.place}
      />
      {listed && (
        <MissingList
          fields={{ ...missing, ...errors }}
          refused={refused}
          onSelect={focus.goTo}
        />
      )}
      <StatusActions
        status={status}
        saving={saving}
        onAction={(action) => void save.run(action)}
      />
      {guard.sheet}
    </Screen>
  );
}

const styles = StyleSheet.create({
  status: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: spacing.s,
  },
});
