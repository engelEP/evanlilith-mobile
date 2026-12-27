import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { request } from "@/api/client";
import { reloadIfStale } from "@/api/mutation-errors";
import { queryKeys } from "@/api/query-keys";
import { settingsResponse, type SettingsUpdate } from "@/contracts/admin-v1";

export function useSettings() {
  return useQuery({
    queryKey: queryKeys.settings,
    queryFn: ({ signal }) =>
      request(settingsResponse, { path: "/settings", signal }),
  });
}

export function useUpdateSettings() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (changes: SettingsUpdate) =>
      request(settingsResponse, {
        method: "PATCH",
        path: "/settings",
        body: changes,
      }),
    onSuccess: (settings) => {
      client.setQueryData(queryKeys.settings, settings);
      void client.invalidateQueries({ queryKey: queryKeys.settings });
    },
    onError: (error) => reloadIfStale(client, queryKeys.settings, error),
  });
}
