import { useState } from "react";

import { useSettings } from "@/api/settings";
import { LoadNotice } from "@/components/load-notice";
import { Screen } from "@/components/screen";
import { ScreenHeader } from "@/components/screen-header";
import { Skeleton } from "@/components/skeleton";
import { SiteEditor } from "@/features/site/site-editor";
import {
  SITE_PANELS,
  siteSchema,
  type SitePanelId,
} from "@/features/site/site-form";
import { SitePanel } from "@/features/site/site-panel";
import { useI18n } from "@/i18n/provider";
import { draftKeys, readDraft } from "@/lib/drafts";
import { TOUCH_TARGET } from "@/theme/tokens";

const EDGES = ["top", "left", "right"] as const;

export function SiteScreen() {
  const { t } = useI18n();
  const settings = useSettings();
  const [editing, setEditing] = useState<SitePanelId | null>(null);
  const [unsaved, setUnsaved] = useState<readonly SitePanelId[]>(() =>
    SITE_PANELS.filter(
      (panel) => readDraft(draftKeys.site(panel), siteSchema) !== null,
    ),
  );
  const { data } = settings;

  function close(panel: SitePanelId, hasDraft: boolean) {
    setEditing(null);
    setUnsaved((current) => [
      ...current.filter((other) => other !== panel),
      ...(hasDraft ? [panel] : []),
    ]);
  }

  return (
    <Screen scroll edges={EDGES}>
      <ScreenHeader title={t.site.title} />
      <LoadNotice
        error={settings.error}
        hasData={data !== undefined}
        onRetry={() => void settings.refetch()}
        retrying={settings.isRefetching}
      />
      {data
        ? SITE_PANELS.map((panel) => (
            <SitePanel
              key={panel}
              panel={panel}
              settings={data}
              unsaved={unsaved.includes(panel)}
              onEdit={() => setEditing(panel)}
            />
          ))
        : !settings.error &&
          SITE_PANELS.map((panel, position) => (
            <Skeleton
              key={panel}
              height={TOUCH_TARGET * 3}
              rounded="card"
              announce={position === 0}
            />
          ))}
      {data && editing && (
        <SiteEditor
          panel={editing}
          settings={data}
          onClose={(hasDraft) => close(editing, hasDraft)}
        />
      )}
    </Screen>
  );
}
