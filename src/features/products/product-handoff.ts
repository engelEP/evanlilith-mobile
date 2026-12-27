import type { FieldErrors } from "@/features/products/product-form";

export type SaveFailureKind = "save" | "publishAfterCreate" | "publishUnknown";

export interface SaveFailure {
  kind: SaveFailureKind;
  error: unknown;
}

/**
 * How publishing a new product ended. Its screen is replaced by the screen of
 * the product, which shows it.
 */
export type Handoff =
  { published: true } | { failure: SaveFailure; errors: FieldErrors };

const handoffs = new Map<string, Handoff>();

export function leaveHandoff(id: string, handoff: Handoff): void {
  handoffs.set(id, handoff);
}

export function readHandoff(id: string): Handoff | undefined {
  return handoffs.get(id);
}

export function dropHandoff(id: string): void {
  handoffs.delete(id);
}
