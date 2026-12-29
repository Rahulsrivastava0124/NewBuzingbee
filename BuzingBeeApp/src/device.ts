// A stable per-install device id. Generated once and kept in SecureStore, so
// it survives app restarts but is wiped on reinstall. Sent as X-BB-Device-Id
// and used to register the device with the backend.
import { Platform, PermissionsAndroid } from "react-native";
import * as SecureStore from "expo-secure-store";
import { uuid } from "expo";
import { API_BASE_URL, setDeviceId } from "./api/client";
import { registerDevice, giveConsent } from "./api/mobile";
import { getPushToken } from "./push";
import { getToken } from "./api/auth";
import { BBCapture } from "./capture/BBCapture";
import { APP_VERSION } from "./update";

const KEY = "buzingbee.deviceId";
const BG_ASKED = "buzingbee.askedBackgroundLocation";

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
export async function ensureDeviceRegistered({ signedIn = false } = {}): Promise<{ hasConsent: boolean }> {
  const deviceId = await getOrCreateDeviceId();
  const res = await registerDevice({
    deviceId,
    hardwareId: BBCapture.hardwareId(),
    signedIn,
    model: (Platform.constants as { Model?: string }).Model || Platform.OS,
    osVersion: String(Platform.Version),
    appVersion: APP_VERSION,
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

const P = PermissionsAndroid.PERMISSIONS;

// Every permission the app uses, asked for together when the app opens (App.tsx):
// call capture, direct calling, notifications and location check-ins. Android
// only prompts for ones not yet granted, and stops asking after "Don't allow" twice.
export async function requestAllPermissions(): Promise<void> {
  if (Platform.OS !== "android") return;
  const v = Number(Platform.Version);
  try {
    const res = await PermissionsAndroid.requestMultiple([
      P.READ_CALL_LOG,
      P.READ_PHONE_STATE,
      v >= 33 ? P.READ_MEDIA_AUDIO : P.READ_EXTERNAL_STORAGE,
      P.CALL_PHONE,
      P.RECORD_AUDIO, // in-app call recording
      P.READ_PHONE_NUMBERS, // this phone's SIM number, for the manager
      ...(v >= 33 ? [P.POST_NOTIFICATIONS] : []),
      P.ACCESS_FINE_LOCATION,
      P.ACCESS_COARSE_LOCATION,
    ]);
    const located =
      res[P.ACCESS_FINE_LOCATION] === "granted" || res[P.ACCESS_COARSE_LOCATION] === "granted";
    // "Allow all the time" must be asked on its own, after the foreground grant.
    // Ask once per install; after that it's changed in the phone's settings.
    if (!located || v < 29 || (await PermissionsAndroid.check(P.ACCESS_BACKGROUND_LOCATION))) return;
    if (await SecureStore.getItemAsync(BG_ASKED)) return;
    await SecureStore.setItemAsync(BG_ASKED, "1");
    await PermissionsAndroid.request(P.ACCESS_BACKGROUND_LOCATION, {
      title: "Share location all the time",
      message:
        "Check-ins send this phone's location to your manager about every 15 minutes, even when the app is closed. On the next screen, choose \"Allow all the time\".",
      buttonPositive: "Continue",
    });
  } catch {
    // A refused or failed prompt just leaves that permission off; the Field
    // phones page shows managers what's missing.
  }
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
