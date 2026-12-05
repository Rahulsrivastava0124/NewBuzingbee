// Low-level API client. Mirrors AdminPanel/src/services/api.js: base URL,
// Bearer token, and the mobile-specific headers the backend expects.
import Constants from "expo-constants";
import { getToken, clearAuth } from "./auth";

// Dev: the backend runs on the same machine as Metro, so reuse the LAN host the
// app was loaded from (a phone can't reach "localhost"). EXPO_PUBLIC_API_URL overrides.
const devHost = (Constants.expoConfig?.hostUri || "localhost").split(":")[0];
export const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_URL ||
  (__DEV__ ? `http://${devHost}:3001/api` : "https://api.buzingbee.com/api");

let deviceId = "";
export const setDeviceId = (id: string) => {
  deviceId = id;
};

export class ApiError extends Error {
  status: number;
  fields?: Record<string, string>;
  constructor(status: number, message: string, fields?: Record<string, string>) {
    super(message);
    this.status = status;
    this.fields = fields;
  }
}

interface RequestOptions {
  method?: "GET" | "POST" | "PUT" | "DELETE";
  body?: unknown;
  auth?: boolean; // default true
}

export async function api<T = unknown>(path: string, opts: RequestOptions = {}): Promise<T> {
  const { method = "GET", body, auth = true } = opts;
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    "X-BB-Client": "android",
  };
  if (deviceId) headers["X-BB-Device-Id"] = deviceId;
  if (auth) {
    const token = await getToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE_URL}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  let data: any = null;
  try {
    data = await res.json();
  } catch {
    // non-JSON (e.g. a gateway error page)
  }

  if (res.status === 401) {
    await clearAuth();
    throw new ApiError(401, data?.message || "Session expired");
  }
  if (!res.ok || data?.success === false) {
    throw new ApiError(res.status, data?.message || `Request failed (${res.status})`, data?.fields);
  }
  return data as T;
}
