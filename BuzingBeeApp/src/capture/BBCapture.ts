// JS wrapper over the native BBCapture module (Android). On platforms/builds
// where the native module isn't present (iOS, or before the native core is
// added), every call is a safe no-op so the rest of the app still runs.
import { NativeModules, Platform } from "react-native";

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
}

const native: BBCaptureNative | undefined = NativeModules.BBCapture;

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
};
