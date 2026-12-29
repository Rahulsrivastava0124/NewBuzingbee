// A new build of the app: what the server has against what is installed here.
// The download goes through the browser, which the phone already lets install apps
// (that is how this one came), so the app itself needs no install permission.
import { Linking } from "react-native";
import Constants from "expo-constants";
import { useQuery } from "@tanstack/react-query";
import { api, API_BASE_URL } from "./api/client";

export const APP_VERSION = Constants.expoConfig?.version ?? "Unknown";
const VERSION_CODE = Constants.expoConfig?.android?.versionCode ?? 0;

// Checked when the app opens and every hour while it stays open; quiet when offline.
export function useAppUpdate() {
  const query = useQuery({
    queryKey: ["app-version"],
    queryFn: () => api<{ version: string; versionCode: number }>("/app/version", { auth: false }),
    staleTime: 60 * 60_000,
    refetchInterval: 60 * 60_000,
    retry: 1,
  });
  // The newer version's name, or null when this phone is up to date (or we can't tell)
  const newer = (d?: { version: string; versionCode: number }) =>
    d && VERSION_CODE > 0 && d.versionCode > VERSION_CODE ? d.version : null;
  return {
    update: newer(query.data),
    checking: query.isFetching,
    // Asks the server now; throws when it can't be reached
    check: async () => newer((await query.refetch({ throwOnError: true })).data),
  };
}

export const downloadUpdate = () => Linking.openURL(`${API_BASE_URL}/app`);
