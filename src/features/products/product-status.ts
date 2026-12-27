import type { StatusTone } from "@/components/status-pill";
import { PRODUCT_STATUSES, type ProductResponse } from "@/contracts/admin-v1";

export type ProductStatus = ProductResponse["status"];

const [DRAFT, PUBLISHED, ARCHIVED] = PRODUCT_STATUSES;

export const STATUS = {
  draft: DRAFT,
  published: PUBLISHED,
  archived: ARCHIVED,
} as const;

export const STATUS_TONES: Record<ProductStatus, StatusTone> = {
  DRAFT: "neutral",
  PUBLISHED: "success",
  ARCHIVED: "outline",
};

export const ALL_STATUSES = "ALL";

export const PRODUCT_FILTERS = [ALL_STATUSES, ...PRODUCT_STATUSES] as const;

export type ProductFilterId = (typeof PRODUCT_FILTERS)[number];
