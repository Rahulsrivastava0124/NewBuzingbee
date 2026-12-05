// JS wrapper over the local Expo module modules/bb-capture (Android). Where the
// native module isn't present (Expo Go, iOS), every call is a safe no-op so the
// rest of the app still runs.
import { requireOptionalNativeModule } from "expo";
import { Platform } from "react-native";

export interface LedgerStatus {
  pending: number;
  uploaded: number;
  quarantined: number;
  configured?: boolean;
}

interface BBCaptureNative {
  start(baseUrl: string, token: string, deviceId: string): Promise<boolean>;
  stop(): Promise<boolean>;
  syncNow(): Promise<LedgerStatus>;
  getLedgerStatus(): Promise<LedgerStatus>;
  call(phone: string): Promise<boolean>;
}

const native = requireOptionalNativeModule<BBCaptureNative>("BBCapture") ?? undefined;

export const captureAvailable = Platform.OS === "android" && !!native;

const EMPTY: LedgerStatus = { pending: 0, uploaded: 0, quarantined: 0, configured: false };

export const BBCapture = {
  available: captureAvailable,
  async start(baseUrl: string, token: string, deviceId: string): Promise<boolean> {
    if (!native) return false;
    return native.start(baseUrl, token, deviceId);
  },
  async stop(): Promise<boolean> {
    if (!native) return false;
    return native.stop();
  },
  async syncNow(): Promise<LedgerStatus> {
    if (!native) return EMPTY;
    return native.syncNow();
  },
  async getLedgerStatus(): Promise<LedgerStatus> {
    if (!native) return EMPTY;
    return native.getLedgerStatus();
  },
  // Place a call directly (ACTION_CALL). false if unavailable → caller uses the dialer.
  async call(phone: string): Promise<boolean> {
    if (!native) return false;
    return native.call(phone);
  },
};
