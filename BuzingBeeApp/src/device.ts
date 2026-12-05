// A stable per-install device id. Generated once and kept in the keychain, so
// it survives app restarts but is wiped on reinstall. Sent as X-BB-Device-Id
// and used to register the device with the backend.
import { Platform } from "react-native";
import * as Keychain from "react-native-keychain";
import { API_BASE_URL, setDeviceId } from "./api/client";
import { registerDevice, giveConsent } from "./api/mobile";
import { getToken } from "./api/auth";
import { BBCapture } from "./capture/BBCapture";

const SERVICE = "buzingbee.device";

// RFC4122-ish v4, good enough as an opaque install id (not security-sensitive).
function uuid(): string {
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

let cached = "";

export async function getOrCreateDeviceId(): Promise<string> {
  if (cached) return cached;
  const existing = await Keychain.getGenericPassword({ service: SERVICE });
  if (existing) {
    cached = existing.password;
  } else {
    cached = uuid();
    await Keychain.setGenericPassword("deviceId", cached, { service: SERVICE });
  }
  setDeviceId(cached);
  return cached;
}

// Call after login (and on app start when signed in): ensure the client has the
// device id and the backend knows this device. Returns whether consent is on.
export async function ensureDeviceRegistered(appVersion = "1.0.0"): Promise<{ hasConsent: boolean }> {
  const deviceId = await getOrCreateDeviceId();
  const res = await registerDevice({
    deviceId,
    model: Platform.constants?.Model || Platform.OS,
    osVersion: String(Platform.Version),
    appVersion,
  });
  return { hasConsent: res.device.hasConsent };
}

export async function acceptRecordingConsent(): Promise<void> {
  await getOrCreateDeviceId(); // make sure the header is set
  await giveConsent();
  await startCapture();
}

// Hand the native capture core its config and start the foreground sync service.
// No-op where the native module isn't present (iOS / before Phase 2 is built in).
export async function startCapture(): Promise<void> {
  if (!BBCapture.available) return;
  const token = await getToken();
  const deviceId = await getOrCreateDeviceId();
  if (!token || !deviceId) return;
  await BBCapture.start(API_BASE_URL, token, deviceId);
}

export async function stopCapture(): Promise<void> {
  if (!BBCapture.available) return;
  await BBCapture.stop();
}
