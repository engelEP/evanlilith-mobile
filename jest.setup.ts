process.env.EXPO_PUBLIC_API_URL = "https://api.test/api/admin/v1";

// Stand-ins for the native parts of the libraries.
jest.mock("react-native-worklets", () =>
  jest.requireActual("react-native-worklets/lib/module/mock"),
);
// Its start-up asks the native module for CSS events, which Jest does not have.
jest.mock("react-native-reanimated/src/initializers", () => ({
  initializeReanimatedModule: () => undefined,
}));
jest.mock("react-native-reanimated", () =>
  jest.requireActual("react-native-reanimated/mock"),
);
jest.mock("react-native-keyboard-controller", () =>
  jest.requireActual("react-native-keyboard-controller/jest"),
);
// A phone in Spanish, the default of the app.
jest.mock("expo-localization", () => ({
  useLocales: () => [{ languageCode: "es" }],
}));
jest.mock("expo-crypto", () => ({
  randomUUID: () => jest.requireActual("node:crypto").randomUUID(),
}));
jest.mock("react-native-sortables", () =>
  jest.requireActual("@/test-support/fake-sortables"),
);
