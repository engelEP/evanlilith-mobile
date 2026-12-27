/**
 * `pnpm phone`: the fake API and the development server, behind one public
 * tunnel, for a phone that cannot reach this computer (WSL, another network).
 */
import { spawn } from "node:child_process";

import { createMockApi } from "./mock-api/server.ts";

const api = createMockApi({ log: (line) => console.log(`mock  ${line}`) });
const { port } = await api.start(0, "127.0.0.1");

const expo = spawn(
  "pnpm",
  ["exec", "expo", "start", "--dev-client", "--tunnel"],
  {
    stdio: "inherit",
    env: {
      ...process.env,
      EXPO_PUBLIC_API_URL: "mock",
      MOCK_API_PORT: String(port),
    },
  },
);

expo.on("exit", (code) => {
  void api.stop().finally(() => process.exit(code ?? 0));
});
// Ctrl+C reaches Expo too, which ends first.
process.on("SIGINT", () => {});
process.on("SIGTERM", () => expo.kill());
