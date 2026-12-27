import { useCallback, useEffect, useRef, useState } from "react";
import type { FieldValues, UseFormReturn } from "react-hook-form";
import { AppState } from "react-native";
import type { z } from "zod";

import { isEqual } from "@/lib/changed-fields";
import { readDraft, removeDraft, saveDraft } from "@/lib/drafts";

export const DRAFT_DELAY_MS = 500;

interface FormDraftOptions<T extends FieldValues, TOutput> {
  key: string;
  /** Of the form values. A stored draft that does not fit is discarded. */
  schema: z.ZodType<T>;
  form: Pick<
    UseFormReturn<T, unknown, TOutput>,
    "subscribe" | "reset" | "formState"
  >;
  /** `false` until the form holds its starting values. */
  enabled?: boolean;
}

export interface FormDraft {
  restored: boolean;
  /** After saving or discarding: deletes the draft and any pending write. */
  clear(): void;
}

export function useFormDraft<T extends FieldValues, TOutput = T>({
  key,
  schema,
  form,
  enabled = true,
}: FormDraftOptions<T, TOutput>): FormDraft {
  const [draftSchema] = useState(() => schema);
  const [loaded, setLoaded] = useState<{ key: string; draft: T | null } | null>(
    null,
  );
  // Read once per key, while rendering, as soon as the form is ready.
  if (enabled && loaded?.key !== key) {
    setLoaded({ key, draft: readDraft(key, draftSchema) });
  }
  const applied = useRef<string | null>(null);
  const pending = useRef<{ values: T } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const cancel = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    pending.current = null;
  }, []);

  useEffect(() => {
    if (!loaded?.draft || applied.current === loaded.key) return;
    applied.current = loaded.key;
    // The loaded values stay as defaults, so the form is dirty.
    form.reset(loaded.draft, { keepDefaultValues: true });
  }, [loaded, form]);

  useEffect(() => {
    if (!enabled) return;

    const flush = () => {
      const change = pending.current;
      cancel();
      if (!change) return;
      try {
        // Back to the loaded values: there is nothing to keep.
        if (isEqual(change.values, form.formState.defaultValues)) {
          removeDraft(key);
        } else {
          saveDraft(key, change.values);
        }
      } catch {
        // A full phone costs the draft, not the form.
      }
    };

    const unsubscribe = form.subscribe({
      formState: { values: true },
      callback: ({ values }) => {
        if (timer.current) clearTimeout(timer.current);
        pending.current = { values };
        timer.current = setTimeout(flush, DRAFT_DELAY_MS);
      },
    });
    const appState = AppState.addEventListener("change", (state) => {
      if (state !== "active") flush();
    });

    return () => {
      unsubscribe();
      appState.remove();
      flush();
    };
  }, [key, enabled, form, cancel]);

  const clear = useCallback(() => {
    cancel();
    removeDraft(key);
    setLoaded({ key, draft: null });
  }, [key, cancel]);

  const restored = loaded?.key === key && loaded.draft !== null;
  return { restored, clear };
}
