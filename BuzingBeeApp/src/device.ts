// A stable per-install device id. Generated once and kept in SecureStore, so
// it survives app restarts but is wiped on reinstall. Sent as X-BB-Device-Id
// and used to register the device with the backend.
import { Platform } from "react-native";
import * as SecureStore from "expo-secure-store";
import { uuid } from "expo";
import { API_BASE_URL, setDeviceId } from "./api/client";
import { registerDevice, giveConsent } from "./api/mobile";
import { getPushToken } from "./push";
import { getToken } from "./api/auth";
import { BBCapture } from "./capture/BBCapture";

const KEY = "buzingbee.deviceId";

let cached = "";

export async function getOrCreateDeviceId(): Promise<string> {
  if (cached) return cached;
  const existing = await SecureStore.getItemAsync(KEY);
  if (existing) {
    cached = existing;
  } else {
    cached = uuid.v4();
    await SecureStore.setItemAsync(KEY, cached);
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
    model: (Platform.constants as { Model?: string }).Model || Platform.OS,
    osVersion: String(Platform.Version),
    appVersion,
    // Sent on every start, so a rotated FCM token is picked up too.
    fcmToken: await getPushToken(),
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
