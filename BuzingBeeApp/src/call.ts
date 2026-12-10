// Placing a call. On the managed Android build the native module dials directly
// (ACTION_CALL, needs CALL_PHONE). Everywhere else (Expo Go, iOS) we fall back to
// the dialer with the number pre-filled.
import { Linking, Platform, PermissionsAndroid } from "react-native";
import { BBCapture } from "./capture/BBCapture";

export const normalizePhone = (phone: string) => phone.replace(/\s/g, "");

// Returns true if the call was placed directly (no dialer), false if it fell
// back to the dialer or couldn't dial.
export async function placeCall(phone: string): Promise<boolean> {
  const num = normalizePhone(phone);
  if (!num) return false;
  BBCapture.markAppCall(num);

  if (Platform.OS === "android" && BBCapture.available) {
    try {
      const granted = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.CALL_PHONE,
        {
          title: "Allow calls",
          message: "BuzingBee needs permission to place calls directly.",
          buttonPositive: "Allow",
          buttonNegative: "Not now",
        },
      );
      if (granted === PermissionsAndroid.RESULTS.GRANTED && (await BBCapture.call(num))) {
        return true;
      }
    } catch {
      // fall through to the dialer
    }
  }

  await Linking.openURL(`tel:${num}`);
  return false;
}
