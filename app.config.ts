import type { ExpoConfig } from "expo/config";

/** Permanent after the first install: a different id is a different app. */
const ANDROID_ID = "com.evanlilith.admin";

/** The project in the Expo account that builds the app. Not a secret. */
const EAS_PROJECT_ID = "4aa538e6-8fba-42db-b246-9ada44f28653";

/** How long opening the app waits for an update before using what it has. */
const UPDATE_WAIT_MS = 5000;

const config: ExpoConfig = {
  name: "EvanLilith Admin",
  slug: "evanlilith-admin",
  scheme: "evanlilith-admin",
  version: "1.2.0",
  platforms: ["android"],
  orientation: "portrait",
  userInterfaceStyle: "light",
  backgroundColor: "#FFFFFF",
  icon: "./assets/images/emblem.png",
  android: {
    package: ANDROID_ID,
    versionCode: 3,
    // Unsaved forms and cached content must not leave the phone in a backup.
    allowBackup: false,
    blockedPermissions: ["android.permission.RECORD_AUDIO"],
    adaptiveIcon: {
      foregroundImage: "./assets/images/emblem.png",
      backgroundColor: "#FFFFFF",
    },
  },
  plugins: [
    "expo-router",
    "expo-font",
    "expo-status-bar",
    "expo-image",
    "expo-web-browser",
    ["expo-secure-store", { configureAndroidBackup: false }],
    [
      "expo-splash-screen",
      {
        backgroundColor: "#FFFFFF",
        image: "./assets/images/emblem.png",
        imageWidth: 120,
      },
    ],
    [
      "expo-localization",
      { supportedLocales: { android: ["es", "en"] }, supportsRTL: false },
    ],
    ["expo-image-picker", { microphonePermission: false }],
  ],
  // An update only reaches installed apps of the same version: raise `version`
  // with every new APK that changes something native.
  runtimeVersion: { policy: "appVersion" },
  updates: {
    url: `https://u.expo.dev/${EAS_PROJECT_ID}`,
    fallbackToCacheTimeout: UPDATE_WAIT_MS,
  },
  extra: { eas: { projectId: EAS_PROJECT_ID } },
  experiments: { typedRoutes: true },
};

export default config;
