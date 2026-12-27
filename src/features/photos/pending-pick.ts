import { z } from "zod";

import { DRAFTS_FOLDER } from "@/lib/drafts";
import { jsonFile } from "@/lib/json-file";

/** Who asked for a photo, in case Android closes the app meanwhile. */
export const pendingPick = jsonFile(
  z.object({ slot: z.string().min(1), route: z.string() }),
  "pending-pick.json",
  DRAFTS_FOLDER,
);
