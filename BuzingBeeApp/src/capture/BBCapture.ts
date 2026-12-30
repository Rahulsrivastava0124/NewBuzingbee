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

export interface RecorderStatus {
  accessibility: boolean; // "BuzingBee call recording" on in Accessibility settings
  microphone: boolean;
  battery: boolean; // allowed to keep running with the screen off
}

interface BBCaptureNative {
  start(baseUrl: string, token: string, deviceId: string): Promise<boolean>;
  stop(): Promise<boolean>;
  syncNow(): Promise<LedgerStatus>;
  getLedgerStatus(): Promise<LedgerStatus>;
  call(phone: string): Promise<boolean>;
  markAppCall(phone: string): void;
  recorderStatus(): Promise<RecorderStatus>;
  hardwareId(): string;
  openAccessibilitySettings(): Promise<boolean>;
  openAppSettings(): Promise<boolean>;
  askBattery(): Promise<boolean>;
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
  // Same across reinstalls of the app; "" where the native module isn't present.
  hardwareId(): string {
    return native?.hardwareId() ?? "";
  },
  async recorderStatus(): Promise<RecorderStatus> {
    if (!native) return { accessibility: false, microphone: false, battery: false };
    return native.recorderStatus();
  },
  async openAccessibilitySettings(): Promise<void> {
    if (native) await native.openAccessibilitySettings();
  },
  async openAppSettings(): Promise<void> {
    if (native) await native.openAppSettings();
  },
  async askBattery(): Promise<void> {
    if (native) await native.askBattery();
  },
  // Remember that the app placed this call (for "app calls only" telecallers)
  markAppCall(phone: string): void {
    native?.markAppCall(phone);
  },
  // Place a call directly (ACTION_CALL). false if unavailable → caller uses the dialer.
  async call(phone: string): Promise<boolean> {
    if (!native) return false;
    return native.call(phone);
  },
};
