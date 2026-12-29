// Auth + token storage. The JWT lives in SecureStore (Android Keystore), not AsyncStorage.
// Login reuses the existing /api/admin/login endpoint.
import * as SecureStore from "expo-secure-store";
import { API_BASE_URL } from "./config";
import type { Admin } from "../types";

const KEY = "buzingbee.auth";

export async function getToken(): Promise<string | null> {
  const stored = await SecureStore.getItemAsync(KEY);
  if (!stored) return null;
  // Stored as JSON { token, exp }.
  try {
    const { token, exp } = JSON.parse(stored) as { token: string; exp: number };
    if (exp && Date.now() >= exp) {
      await clearAuth();
      return null;
    }
    return token;
  } catch {
    return null;
  }
}

// Hermes provides atob at runtime; RN typings just do not declare it.
declare const atob: (data: string) => string;

function decodeExpiry(token: string): number {
  try {
    const payload = JSON.parse(
      decodeURIComponent(
        atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))
          .split("")
          .map((c: string) => "%" + c.charCodeAt(0).toString(16).padStart(2, "0"))
          .join(""),
      ),
    );
    return payload?.exp ? Number(payload.exp) * 1000 : 0;
  } catch {
    return 0;
  }
}

async function storeToken(token: string) {
  const exp = decodeExpiry(token);
  await SecureStore.setItemAsync(KEY, JSON.stringify({ token, exp }));
}

export async function clearAuth() {
  await SecureStore.deleteItemAsync(KEY);
}

export interface LoginResult {
  admin: Admin;
}

// Sign-in is by one-time code only (no passwords), same as the web admin: the code
// goes by WhatsApp to the phone saved on the admin/team account.
async function post<T>(path: string, body: object): Promise<T> {
  const res = await fetch(`${API_BASE_URL}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data?.success === false) throw new Error(data?.message || "Request failed");
  return data as T;
}

// `portal: "app"` makes the server pick the telecaller account on this number and
// refuse anyone who isn't a telecaller.
export const sendLoginOtp = (phone: string) =>
  post<{ resendAfterSeconds: number; expiresInSeconds: number }>("/admin/login/otp/send", { phone, portal: "app" });

export async function verifyLoginOtp(phone: string, code: string): Promise<LoginResult> {
  const data = await post<{ token?: string; data: Admin }>("/admin/login/otp/verify", { phone, code, portal: "app" });
  if (!data.token) throw new Error("No token returned");
  await storeToken(data.token);
  return { admin: data.data };
}

export async function logout() {
  await clearAuth();
}
