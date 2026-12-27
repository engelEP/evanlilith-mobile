import { z } from "zod";

import { galleryUpdate } from "@/contracts/admin-v1";

/** Read from the contract, so that the limit is written once. */
export const GALLERY_MAX =
  z.toJSONSchema(galleryUpdate.shape.imageIds).maxItems ??
  Number.POSITIVE_INFINITY;
