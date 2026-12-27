import { focusManager, onlineManager, type Query } from "@tanstack/react-query";
import { PersistQueryClientProvider } from "@tanstack/react-query-persist-client";
import Constants from "expo-constants";
import * as Network from "expo-network";
import type { ReactNode } from "react";
import { AppState } from "react-native";

import { PERSIST_MAX_AGE_MS, queryClient } from "@/api/query-client";
import { queryPersister } from "@/api/query-persister";

onlineManager.setEventListener((setOnline) => {
  const update = ({ isConnected }: Network.NetworkState) =>
    setOnline(isConnected !== false);
  const subscription = Network.addNetworkStateListener(update);
  Network.getNetworkStateAsync().then(update, () => undefined);
  return () => subscription.remove();
});

focusManager.setEventListener((setFocused) => {
  const subscription = AppState.addEventListener("change", (state) =>
    setFocused(state === "active"),
  );
  return () => subscription.remove();
});

const persistOptions = {
  persister: queryPersister,
  maxAge: PERSIST_MAX_AGE_MS,
  buster: Constants.expoConfig?.version ?? "",
  dehydrateOptions: {
    shouldDehydrateQuery: ({ state, meta }: Query) =>
      state.data !== undefined && meta?.persist !== false,
    shouldDehydrateMutation: () => false,
  },
};

export function QueryProvider({ children }: { children: ReactNode }) {
  return (
    <PersistQueryClientProvider
      client={queryClient}
      persistOptions={persistOptions}
    >
      {children}
    </PersistQueryClientProvider>
  );
}
