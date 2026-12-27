import type {
  PersistedClient,
  Persister,
} from "@tanstack/react-query-persist-client";
import { z } from "zod";

import { jsonFile } from "@/lib/json-file";

const FILE_NAME = "query-cache.json";
export const PERSIST_DELAY_MS = 1000;

const saved = z.object({
  timestamp: z.number(),
  buster: z.string(),
  clientState: z.object({
    mutations: z.array(z.unknown()),
    queries: z.array(
      z.object({
        queryHash: z.string(),
        queryKey: z.array(z.unknown()),
        state: z.record(z.string(), z.unknown()),
      }),
    ),
  }),
});

const persistedClient = z.custom<PersistedClient>(
  (value) => saved.safeParse(value).success,
);

const pagesOf = z.looseObject({
  pages: z.array(z.unknown()),
  pageParams: z.array(z.unknown()),
});

/** Only the first page of a list: opening the app would ask for all of them. */
function shortened(data: unknown): unknown {
  const result = pagesOf.safeParse(data);
  if (!result.success) return data;
  const { pages, pageParams } = result.data;
  return { pages: pages.slice(0, 1), pageParams: pageParams.slice(0, 1) };
}

/**
 * A query whose last refresh failed still holds good data: it is saved as a
 * successful one, without the error.
 */
function toSave(client: PersistedClient): PersistedClient {
  const { clientState } = client;
  return {
    ...client,
    clientState: {
      mutations: [],
      queries: clientState.queries.map((query) => ({
        ...query,
        state: {
          ...query.state,
          data: shortened(query.state.data),
          status: "success",
          fetchStatus: "idle",
          error: null,
          fetchFailureReason: null,
          fetchFailureCount: 0,
        },
      })),
    },
  };
}

export function createFilePersister(): Persister {
  const file = jsonFile(persistedClient, FILE_NAME);
  let latest: PersistedClient | null = null;
  let timer: ReturnType<typeof setTimeout> | null = null;

  function cancel() {
    if (timer) clearTimeout(timer);
    timer = null;
    latest = null;
  }

  return {
    persistClient(client) {
      latest = client;
      timer ??= setTimeout(() => {
        const next = latest;
        cancel();
        try {
          if (next) file.write(toSave(next));
        } catch {
          // A full phone costs the offline copy, not the app.
        }
      }, PERSIST_DELAY_MS);
    },
    restoreClient: () => file.read() ?? undefined,
    removeClient() {
      cancel();
      file.remove();
    },
  };
}

export const queryPersister = createFilePersister();
