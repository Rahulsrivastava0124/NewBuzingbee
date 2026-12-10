// Push notifications (FCM via expo-notifications). The FCM device token is sent
// to the backend with device registration (Device.fcmToken); the backend pushes
// call tasks, new lead assignments and the morning follow-up summary.
import { Platform } from "react-native";
import Constants, { ExecutionEnvironment } from "expo-constants";
import * as Notifications from "expo-notifications";

// "dial": the web panel's Call button asked this phone to call a lead now; `at` makes
// each request distinct, so the same lead can be called again.
export type PushData = { type?: "task" | "lead" | "followups" | "dial"; leadId?: string; taskId?: string; at?: string };

// Show banners even while the app is open.
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

// Asks for permission and returns the FCM token, or "" when push isn't possible:
// Expo Go (no remote push since SDK 53), permission denied, or the build has no
// google-services.json yet.
export async function getPushToken(): Promise<string> {
  if (Platform.OS !== "android") return "";
  if (Constants.executionEnvironment === ExecutionEnvironment.StoreClient) return "";
  try {
    // Must match the channel_id the backend sends (pushService.buildMessage).
    await Notifications.setNotificationChannelAsync("default", {
      name: "Calls & follow-ups",
      importance: Notifications.AndroidImportance.HIGH,
    });
    let { status } = await Notifications.getPermissionsAsync();
    if (status !== "granted") status = (await Notifications.requestPermissionsAsync()).status;
    if (status !== "granted") return "";
    const token = await Notifications.getDevicePushTokenAsync();
    return typeof token.data === "string" ? token.data : "";
  } catch {
    return ""; // no Firebase config in this build → push stays off
  }
}

export const pushData = (n: Notifications.Notification): PushData =>
  (n.request.content.data ?? {}) as PushData;
