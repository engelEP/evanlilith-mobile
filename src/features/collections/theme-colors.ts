import type { CategoryResponse } from "@/contracts/admin-v1";
import type { ColorToken } from "@/theme/tokens";

export const THEME_COLORS: Record<CategoryResponse["theme"], ColorToken> = {
  LAVENDER: "lavender",
  PETAL: "petal",
  MIST: "mist",
  OUTLINE: "white",
};
