import React, { useCallback, useEffect, useState } from "react";
import {
  View,
  Text,
  Alert,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Image,
} from "react-native";
import * as Clipboard from "expo-clipboard";
import type { RootProps } from "../navigation";
import { sendLoginOtp, verifyLoginOtp } from "../api/auth";
import { ensureDeviceRegistered, startCapture } from "../device";
import { ScreenView, Button, Input, Icon } from "../components/ui";
import { colors, spacing, radius, font } from "../theme";

type Props = RootProps<"Login">;

// Pulls the first 6-digit run out of any text (e.g. "Your code is 483920").
const extractCode = (text: string) => text.match(/\d{6}/)?.[0] ?? "";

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

  const digits = phone.replace(/\D/g, "");

  const send = async () => {
    if (digits.length < 10) {
      Alert.alert("Enter your 10-digit mobile number");
      return;
    }
    setBusy(true);
    try {
      const res = await sendLoginOtp(digits);
      setStep("code");
      setCode("");
      setWait(res.resendAfterSeconds || 60);
    } catch (e: any) {
      Alert.alert("Could not send code", e?.message || "Try again");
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
          const { hasConsent } = await ensureDeviceRegistered();
          next = hasConsent ? "Main" : "Consent";
          if (hasConsent) await startCapture();
        } catch {
          // Device registration can be retried later; don't block sign-in.
        }
        navigation.reset({ index: 0, routes: [{ name: next }] });
      } catch (e: any) {
        setCode("");
        Alert.alert("Sign-in failed", e?.message || "Try again");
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
    const text = await Clipboard.getStringAsync();
    const found = extractCode(text);
    if (found) onChangeCode(found);
    else Alert.alert("No code found", "Copy the 6-digit code from WhatsApp first.");
  };

  return (
    <ScreenView edges={["top", "bottom"]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={styles.wrap}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.brandBlock}>
            <Image source={require("../../assets/logo.png")} style={styles.logo} resizeMode="contain" />
            <Text style={styles.brandName}>BuzingBee</Text>
            <Text style={styles.brandSub}>Field CRM</Text>
          </View>

          <View style={styles.card}>
            {step === "phone" ? (
              <>
                <Text style={styles.heading}>Sign in</Text>
                <Text style={styles.subheading}>
                  Enter the mobile number saved on your account. We'll send a code on WhatsApp.
                </Text>
                <Input
                  label="Mobile number"
                  placeholder="98765 43210"
                  keyboardType="phone-pad"
                  autoComplete="tel"
                  textContentType="telephoneNumber"
                  maxLength={14}
                  value={phone}
                  onChangeText={setPhone}
                  onSubmitEditing={send}
                  returnKeyType="send"
                  style={styles.phoneInput}
                />
                <Button
                  label="Send code"
                  icon="message-circle"
                  onPress={send}
                  loading={busy}
                  style={styles.cta}
                />
              </>
            ) : (
              <>
                <Text style={styles.heading}>Enter code</Text>
                <Text style={styles.subheading}>
                  Sent on WhatsApp to <Text style={styles.strong}>{digits}</Text>
                </Text>
                <View style={styles.codeRow}>
                  <Icon name="lock" size={18} color={colors.textFaint} />
                  <Text style={styles.codeFieldLabel}>6-digit code</Text>
                  <Pressable onPress={pasteCode} hitSlop={8} style={styles.pasteBtn}>
                    <Icon name="clipboard" size={14} color={colors.brand} />
                    <Text style={styles.pasteText}>Paste</Text>
                  </Pressable>
                </View>
                <Input
                  placeholder="••••••"
                  keyboardType="number-pad"
                  autoComplete="sms-otp"
                  textContentType="oneTimeCode"
                  importantForAutofill="yes"
                  maxLength={6}
                  autoFocus
                  value={code}
                  onChangeText={onChangeCode}
                  onSubmitEditing={() => verify(code)}
                  returnKeyType="go"
                  style={styles.codeInput}
                />
                <Button
                  label="Sign in"
                  icon="log-in"
                  onPress={() => verify(code)}
                  loading={busy}
                  disabled={code.length !== 6}
                  style={styles.cta}
                />
                <View style={styles.row}>
                  <Pressable onPress={() => setStep("phone")} disabled={busy} hitSlop={8}>
                    <Text style={styles.link}>Change number</Text>
                  </Pressable>
                  <Pressable onPress={send} disabled={busy || wait > 0} hitSlop={8}>
                    <Text style={[styles.link, wait > 0 && styles.linkOff]}>
                      {wait > 0 ? `Resend in ${wait}s` : "Resend code"}
                    </Text>
                  </Pressable>
                </View>
              </>
            )}
          </View>

          <Text style={styles.footer}>Protected by one-time codes · No passwords</Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </ScreenView>
  );
}

const styles = StyleSheet.create({
  wrap: { flexGrow: 1, justifyContent: "center", padding: spacing.xl, gap: spacing.xl },
  brandBlock: { alignItems: "center", gap: spacing.sm },
  logo: { width: 112, height: 112 },
  brandName: { ...font.h1, color: colors.text, marginTop: spacing.sm },
  brandSub: { ...font.body, color: colors.textMuted },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    padding: spacing.xl,
    gap: spacing.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    shadowColor: "#0B1220",
    shadowOpacity: 0.07,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 10 },
    elevation: 3,
  },
  heading: { ...font.h2, color: colors.text },
  subheading: { ...font.body, color: colors.textMuted, lineHeight: 21, marginBottom: spacing.xs },
  strong: { color: colors.text, fontWeight: "700" },
  phoneInput: { fontSize: 18, letterSpacing: 1 },
  codeRow: { flexDirection: "row", alignItems: "center", gap: spacing.sm, marginBottom: 6 },
  codeFieldLabel: { ...font.bodyStrong, color: colors.text, flex: 1 },
  pasteBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: radius.pill,
    backgroundColor: colors.brandTint,
  },
  pasteText: { color: colors.brand, fontWeight: "700", fontSize: 13 },
  codeInput: { fontSize: 26, letterSpacing: 12, textAlign: "center", fontWeight: "700" },
  cta: { marginTop: spacing.sm },
  row: { flexDirection: "row", justifyContent: "space-between", marginTop: spacing.xs },
  link: { color: colors.brand, fontWeight: "700", fontSize: 14 },
  linkOff: { color: colors.textFaint },
  footer: { ...font.small, color: colors.textFaint, textAlign: "center" },
});
