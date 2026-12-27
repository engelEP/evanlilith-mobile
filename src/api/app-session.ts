import * as SecureStore from "expo-secure-store";

import { supabaseAuth } from "@/api/auth";
import { request, setTokenSource } from "@/api/client";
import { queryClient } from "@/api/query-client";
import { queryPersister } from "@/api/query-persister";
import { createSession, type ClearCause } from "@/api/session";
import { configResponse, meResponse } from "@/contracts/admin-v1";
import { removeAllDrafts } from "@/lib/drafts";
import { jsonFile } from "@/lib/json-file";

/**
 * An expired session keeps everything for the next sign in. A forbidden one
 * forgets the content, but never what was typed.
 */
async function clearData(cause: ClearCause) {
  if (cause === "expired") return;
  queryClient.clear();
  await queryPersister.removeClient();
  if (cause === "signOut") removeAllDrafts();
}

export const session = createSession({
  auth: supabaseAuth,
  secureStore: SecureStore,
  configFile: jsonFile(configResponse, "config.json"),
  fetchConfig: () =>
    request(configResponse, { path: "/config", anonymous: true }),
  verifyAdmin: () => request(meResponse, { path: "/me" }),
  clearData,
});

setTokenSource(session);
