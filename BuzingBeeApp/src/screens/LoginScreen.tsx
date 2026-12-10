import React, { useCallback, useEffect, useState } from "react";
import { View, Text, TextInput, Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, Image } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import * as Clipboard from "expo-clipboard";
import type { RootProps } from "../navigation";
import { sendLoginOtp, verifyLoginOtp } from "../api/auth";
import { ensureDeviceRegistered, startCapture } from "../device";
import { Button } from "../components/ui";
import { colors } from "../theme";

type Props = RootProps<"Login">;

// Pulls the first 6-digit run out of any text (e.g. "Your code is 483920").
const extractCode = (text: string) => text.match(/\d{6}/)?.[0] ?? "";
const pretty = (d: string) => (d.length === 10 ? `${d.slice(0, 5)} ${d.slice(5)}` : d);

// Two steps: mobile number -> 6-digit code sent on WhatsApp. Works for admins and
// team members whose phone is saved on their account and who have CRM access.
export default function LoginScreen({ navigation }: Props) {
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [step, setStep] = useState<"phone" | "code">("phone");
  const [busy, setBusy] = useState(false);
  const [wait, setWait] = useState(0); // seconds until "Resend" is allowed

  useEffect(() => {
    if (wait <= 0) return;
    const t = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  // Autofill may give "+91 98765 43210": keep the last 10 digits.
  const digits = phone.replace(/\D/g, "").slice(-10);

  const send = async () => {
    if (digits.length < 10) return;
    setBusy(true);
    try {
      const res = await sendLoginOtp(digits);
      setStep("code");
      setCode("");
      setWait(res.resendAfterSeconds || 60);
    } catch (e: any) {
      Alert.alert("Code not sent", e?.message || "Check the number and your connection, then try again.");
    } finally {
      setBusy(false);
    }
  };

  const verify = useCallback(
    async (value: string) => {
      if (!/^\d{6}$/.test(value) || busy) return;
      setBusy(true);
      try {
        await verifyLoginOtp(digits, value);
        let next: "Main" | "Consent" = "Main";
        try {
          const { hasConsent } = await ensureDeviceRegistered({ signedIn: true });
          next = hasConsent ? "Main" : "Consent";
          if (hasConsent) await startCapture();
        } catch {
          // Device registration can be retried later; don't block sign-in.
        }
        navigation.reset({ index: 0, routes: [{ name: next }] });
      } catch (e: any) {
        setCode("");
        Alert.alert("Wrong or expired code", e?.message || "Check the latest WhatsApp message and try again.");
      } finally {
        setBusy(false);
      }
    },
    [busy, digits, navigation],
  );

  // Typing or autofill: keep digits only, and submit automatically at 6.
  const onChangeCode = (text: string) => {
    const clean = text.replace(/\D/g, "").slice(0, 6);
    setCode(clean);
    if (clean.length === 6) verify(clean);
  };

  // Paste the code copied from WhatsApp (the reliable autofill path, since the
  // code doesn't arrive by SMS).
  const pasteCode = async () => {
    const found = extractCode(await Clipboard.getStringAsync());
    if (found) onChangeCode(found);
    else Alert.alert("No code copied", "Long-press the code in WhatsApp, copy it, then tap Paste.");
  };

  return (
    <SafeAreaView edges={["top", "bottom"]} className="flex-1 bg-card">
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1 }}>
        <ScrollView
          contentContainerClassName="grow px-6 pb-6 pt-10"
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Image source={require("../../assets/logo.png")} style={{ width: 64, height: 64 }} resizeMode="contain" />

          {step === "phone" ? (
            <>
              <Text className="mt-8 text-[32px] font-extrabold leading-[38px] tracking-tight text-ink">
                Sign in to BuzingBee
              </Text>
              <Text className="mt-2 text-[16px] leading-[23px] text-muted">
                Use the mobile number on your account. We'll send a 6-digit code on WhatsApp.
              </Text>

              <View className="mt-8 flex-row items-center rounded-2xl bg-bg px-4">
                <Text className="text-[20px] font-semibold text-muted">+91</Text>
                <View className="mx-3 h-6 w-px" style={{ backgroundColor: colors.borderStrong }} />
                <TextInput
                  className="flex-1 py-4 text-[20px] font-semibold text-ink"
                  style={{ letterSpacing: 1 }}
                  placeholder="98765 43210"
                  placeholderTextColor={colors.textFaint}
                  keyboardType="phone-pad"
                  autoComplete="tel"
                  textContentType="telephoneNumber"
                  maxLength={14}
                  autoFocus
                  value={phone}
                  onChangeText={setPhone}
                  onSubmitEditing={send}
                  returnKeyType="send"
                  accessibilityLabel="Mobile number"
                  cursorColor={colors.text}
                  selectionColor={colors.brand}
                />
              </View>

              <View className="min-h-8 flex-1" />
              <Button label="Send code" onPress={send} loading={busy} disabled={digits.length < 10} />
            </>
          ) : (
            <>
              <Text className="mt-8 text-[32px] font-extrabold leading-[38px] tracking-tight text-ink">
                Enter the code
              </Text>
              <Text className="mt-2 text-[16px] leading-[23px] text-muted">
                Sent on WhatsApp to <Text className="font-semibold text-ink">+91 {pretty(digits)}</Text>
              </Text>

              {/* Six boxes drawn over one real input, so typing, autofill and
                  paste all go through the same field. */}
              <View className="mt-8">
                <View className="flex-row gap-2">
                  {Array.from({ length: 6 }, (_, i) => {
                    const active = i === code.length && !busy;
                    return (
                      <View
                        key={i}
                        className={`h-16 flex-1 items-center justify-center rounded-xl bg-bg ${
                          active ? "border-2 border-ink" : ""
                        }`}
                      >
                        <Text className="text-[26px] font-bold text-ink">{code[i] ?? ""}</Text>
                      </View>
                    );
                  })}
                </View>
                <TextInput
                  value={code}
                  onChangeText={onChangeCode}
                  keyboardType="number-pad"
                  autoComplete="sms-otp"
                  textContentType="oneTimeCode"
                  importantForAutofill="yes"
                  maxLength={6}
                  autoFocus
                  caretHidden
                  accessibilityLabel="6-digit code"
                  style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, opacity: 0, fontSize: 1 }}
                />
              </View>

              <View className="mt-4 flex-row items-center justify-between">
                <Pressable onPress={pasteCode} hitSlop={8} disabled={busy}>
                  <Text className="text-[15px] font-semibold text-brand-dark">Paste from WhatsApp</Text>
                </Pressable>
                <Pressable onPress={send} disabled={busy || wait > 0} hitSlop={8}>
                  <Text className={`text-[15px] font-semibold ${wait > 0 ? "text-faint" : "text-brand-dark"}`}>
                    {wait > 0 ? `Resend in ${wait}s` : "Resend code"}
                  </Text>
                </Pressable>
              </View>

              <View className="min-h-8 flex-1" />
              <Button label="Sign in" onPress={() => verify(code)} loading={busy} disabled={code.length !== 6} />
              <Pressable onPress={() => setStep("phone")} disabled={busy} hitSlop={8} className="mt-4 self-center">
                <Text className="text-[15px] font-semibold text-muted">Use a different number</Text>
              </Pressable>
            </>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
