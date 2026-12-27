const { defineConfig } = require("eslint/config");
const expo = require("eslint-config-expo/flat");
const prettier = require("eslint-config-prettier/flat");

const noImports = (group, message) => ({
  "no-restricted-imports": ["error", { patterns: [{ group, message }] }],
});

module.exports = defineConfig([
  { ignores: ["dist/*", ".expo/*", "coverage/*", "expo-env.d.ts"] },
  expo,
  prettier,
  {
    files: ["**/*.{ts,tsx}"],
    rules: {
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/no-non-null-assertion": "error",
      "@typescript-eslint/ban-ts-comment": "error",
      "@typescript-eslint/consistent-type-imports": "error",
      "no-console": "error",
    },
  },
  {
    files: ["scripts/**"],
    rules: { "no-console": "off" },
  },
  {
    files: ["src/{api,components,hooks,i18n,lib,theme,constants}/**"],
    rules: noImports(["@/features/*", "@/app/*"], "Shared code is below it."),
  },
]);
