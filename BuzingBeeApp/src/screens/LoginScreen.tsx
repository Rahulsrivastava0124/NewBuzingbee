import React, { useState } from "react";
import { View, Text, TextInput, Pressable, Alert, StyleSheet } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { RootStackParamList } from "../App";
import { login } from "../api/auth";
import { ensureDeviceRegistered, startCapture } from "../device";

type Props = NativeStackScreenProps<RootStackParamList, "Login">;

export default function LoginScreen({ navigation }: Props) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  const onSubmit = async () => {
    if (!email || !password) {
      Alert.alert("Enter your email and password");
      return;
    }
    setBusy(true);
    try {
      await login(email.trim(), password);
      let next: "Leads" | "Consent" = "Leads";
      try {
        const { hasConsent } = await ensureDeviceRegistered();
        next = hasConsent ? "Leads" : "Consent";
        if (hasConsent) await startCapture();
      } catch {
        // Device registration can be retried later; don't block sign-in.
      }
      navigation.reset({ index: 0, routes: [{ name: next }] });
    } catch (e: any) {
      Alert.alert("Login failed", e?.message || "Try again");
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.wrap}>
      <Text style={styles.title}>BuzingBee</Text>
      <Text style={styles.sub}>Field CRM</Text>
      <TextInput
        style={styles.input}
        placeholder="Email"
        autoCapitalize="none"
        keyboardType="email-address"
        value={email}
        onChangeText={setEmail}
      />
      <TextInput
        style={styles.input}
        placeholder="Password"
        secureTextEntry
        value={password}
        onChangeText={setPassword}
      />
      <Pressable style={[styles.btn, busy && styles.btnDisabled]} onPress={onSubmit} disabled={busy}>
        <Text style={styles.btnText}>{busy ? "Signing in…" : "Sign in"}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, padding: 24, justifyContent: "center", gap: 12 },
  title: { fontSize: 32, fontWeight: "800", color: "#e08a2a", textAlign: "center" },
  sub: { fontSize: 14, color: "#888", textAlign: "center", marginBottom: 24 },
  input: { borderWidth: 1, borderColor: "#ddd", borderRadius: 10, padding: 14, fontSize: 16 },
  btn: { backgroundColor: "#e08a2a", borderRadius: 10, padding: 16, alignItems: "center", marginTop: 8 },
  btnDisabled: { opacity: 0.6 },
  btnText: { color: "#fff", fontWeight: "700", fontSize: 16 },
});
