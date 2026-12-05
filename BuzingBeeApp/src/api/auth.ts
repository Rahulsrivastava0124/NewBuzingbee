// Auth + token storage. The JWT lives in the device keychain, not AsyncStorage.
// Login reuses the existing /api/admin/login endpoint.
import * as Keychain from "react-native-keychain";
import { API_BASE_URL } from "./client";
import type { Admin } from "../types";

const SERVICE = "buzingbee.auth";

export async function getToken(): Promise<string | null> {
  const creds = await Keychain.getGenericPassword({ service: SERVICE });
  if (!creds) return null;
  // Stored as JSON { token, exp } under the password field.
  try {
    const { token, exp } = JSON.parse(creds.password) as { token: string; exp: number };
    if (exp && Date.now() >= exp) {
      await clearAuth();
      return null;
    }
    return token;
  } catch {
    return null;
  }
}

function decodeExpiry(token: string): number {
  try {
    const payload = JSON.parse(
      decodeURIComponent(
        atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))
          .split("")
          .map((c) => "%" + c.charCodeAt(0).toString(16).padStart(2, "0"))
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
  await Keychain.setGenericPassword("token", JSON.stringify({ token, exp }), { service: SERVICE });
}

export async function clearAuth() {
  await Keychain.resetGenericPassword({ service: SERVICE });
}

export interface LoginResult {
  admin: Admin;
}

// Uses the shared admin login. `portal: "crm"` matches the web CRM sign-in rule.
export async function login(email: string, password: string): Promise<LoginResult> {
  const res = await fetch(`${API_BASE_URL}/admin/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password, portal: "crm" }),
  });
  const data = await res.json();
  if (!res.ok || data?.success === false) {
    throw new Error(data?.message || "Login failed");
  }
  if (!data.token) throw new Error("No token returned");
  await storeToken(data.token);
  // The login endpoint returns the account under `data`.
  return { admin: data.data as Admin };
}

export async function logout() {
  await clearAuth();
}
