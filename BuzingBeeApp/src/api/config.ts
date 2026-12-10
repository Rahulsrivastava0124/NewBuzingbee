// Backend address, in its own file so auth.ts and client.ts can both read it
// without importing each other.
import Constants from "expo-constants";

// Dev: the backend runs on the same machine as Metro, so reuse the LAN host the
// app was loaded from (a phone can't reach "localhost"). EXPO_PUBLIC_API_URL overrides.
const devHost = (Constants.expoConfig?.hostUri || "localhost").split(":")[0];
export const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_URL ||
  (__DEV__ ? `http://${devHost}:3001/api` : "https://api.buzingbee.com/api");
