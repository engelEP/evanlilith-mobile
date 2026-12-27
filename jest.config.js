/** @type {import('jest').Config} */
module.exports = {
  preset: "jest-expo/android",
  setupFilesAfterEnv: ["./jest.setup.ts"],
  testMatch: [
    "<rootDir>/src/**/*.test.{ts,tsx}",
    "<rootDir>/scripts/**/*.test.ts",
  ],
  moduleNameMapper: {
    // Jest cannot load the ES module that React Native gets.
    "^lucide-react-native$":
      "<rootDir>/node_modules/lucide-react-native/dist/cjs/lucide-react-native.js",
    "^@/assets/(.*)$": "<rootDir>/assets/$1",
    "^@/(.*)$": "<rootDir>/src/$1",
  },
  transformIgnorePatterns: [
    "node_modules/(?!(?:\\.pnpm/[^/]+/node_modules/)?((jest-)?react-native|@react-native|expo|@expo|react-navigation|@react-navigation|lucide-react-native|standard-navigation))",
  ],
  clearMocks: true,
};
