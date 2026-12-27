import { Tabs } from "expo-router/js-tabs";
import {
  Images,
  LayoutGrid,
  Settings,
  Sparkles,
  Type,
  type LucideIcon,
} from "lucide-react-native";

import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useI18n } from "@/i18n/provider";
import { colors, fontFamilies, spacing, TOUCH_TARGET } from "@/theme/tokens";

const tint = (focused: boolean) => (focused ? colors.violet : colors.mauveGray);

const tabIcon = (Icon: LucideIcon) =>
  function TabIcon({ focused }: { focused: boolean }) {
    return <Icon size={24} color={tint(focused)} aria-hidden />;
  };

export default function TabsLayout() {
  const { t } = useI18n();
  const insets = useSafeAreaInsets();
  const tabs = [
    { name: "index", title: t.common.tabs.products, icon: Sparkles },
    { name: "collections", title: t.common.tabs.collections, icon: LayoutGrid },
    { name: "gallery", title: t.common.tabs.gallery, icon: Images },
    { name: "site", title: t.common.tabs.site, icon: Type },
    { name: "settings", title: t.common.tabs.settings, icon: Settings },
  ];

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarHideOnKeyboard: true,
        tabBarActiveTintColor: tint(true),
        tabBarInactiveTintColor: tint(false),
        // Five names share the width: they cannot grow like the rest.
        tabBarAllowFontScaling: false,
        tabBarLabelStyle: {
          fontFamily: fontFamilies.strong,
          fontSize: 11,
          lineHeight: 16,
        },
        tabBarItemStyle: { paddingHorizontal: 0 },
        tabBarStyle: {
          height: TOUCH_TARGET + spacing.l + insets.bottom,
          paddingTop: spacing.xs,
          backgroundColor: colors.white,
          borderTopColor: colors.border,
          elevation: 0,
        },
        sceneStyle: { backgroundColor: colors.white },
      }}
    >
      {tabs.map(({ name, title, icon }) => (
        <Tabs.Screen
          key={name}
          name={name}
          options={{ title, tabBarIcon: tabIcon(icon) }}
        />
      ))}
    </Tabs>
  );
}
