/** `pnpm mock`: a fake admin API, Supabase Auth and Storage on one port. */
import { dirname, join } from "node:path";
import { parseArgs } from "node:util";

import { z } from "zod";

import { API_BASE } from "./router.ts";
import { createMockApi } from "./server.ts";

const DEFAULT_PORT = "4000";

const options = z.object({
  port: z.coerce.number().int().min(0).max(65_535),
  "token-seconds": z.coerce.number().int().min(1),
  "extra-products": z.coerce.number().int().min(0),
});

async function main(): Promise<void> {
  const { values } = parseArgs({
    options: {
      port: { type: "string", default: DEFAULT_PORT },
      "token-seconds": { type: "string", default: "3600" },
      "extra-products": { type: "string", default: "0" },
    },
  });
  const parsed = options.parse(values);
  const api = createMockApi({
    tokenSeconds: parsed["token-seconds"],
    extraProducts: parsed["extra-products"],
    log: (line) => console.log(line),
  });
  const { port } = await api.start(parsed.port);
  const accounts = join(dirname(process.argv[1] ?? "."), "accounts.ts");

  console.log(`Mock API with test data: http://localhost:${port}${API_BASE}`);
  console.log(
    `Android emulator: http://10.0.2.2:${port}${API_BASE}. A phone: use the address of this computer.`,
  );
  console.log(`Test accounts: ${accounts}`);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : "unknown error");
  process.exitCode = 1;
});
