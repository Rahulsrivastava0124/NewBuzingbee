import React, { useState } from "react";
import { View, Text, Pressable, ScrollView, Alert, StyleSheet } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { RootStackParamList } from "../App";
import { acceptRecordingConsent } from "../device";

type Props = NativeStackScreenProps<RootStackParamList, "Consent">;

// Shown once per device before any call recording is uploaded. Recording calls
// has legal consent requirements; the agent must acknowledge here.
export default function ConsentScreen({ navigation }: Props) {
  const [busy, setBusy] = useState(false);

  const accept = async () => {
    setBusy(true);
    try {
      await acceptRecordingConsent();
      navigation.reset({ index: 0, routes: [{ name: "Leads" }] });
    } catch (e: any) {
      Alert.alert("Could not save consent", e?.message || "Try again");
    } finally {
      setBusy(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.wrap}>
      <Text style={styles.title}>Call recording</Text>
      <Text style={styles.body}>
        This device records your business calls with leads and uploads them to BuzingBee so your
        team can review them. Recordings are stored securely and used only for sales quality,
        training, and record-keeping.
      </Text>
      <Text style={styles.body}>
        You are responsible for informing the other party that the call is being recorded, as
        required by law. By continuing you confirm you will do so.
      </Text>
      <Pressable style={[styles.btn, busy && styles.disabled]} onPress={accept} disabled={busy}>
        <Text style={styles.btnText}>{busy ? "Saving…" : "I understand and agree"}</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  wrap: { padding: 24, gap: 16, flexGrow: 1, justifyContent: "center" },
  title: { fontSize: 24, fontWeight: "800" },
  body: { fontSize: 15, lineHeight: 22, color: "#444" },
  btn: { backgroundColor: "#e08a2a", borderRadius: 10, padding: 16, alignItems: "center", marginTop: 12 },
  disabled: { opacity: 0.6 },
  btnText: { color: "#fff", fontWeight: "700", fontSize: 16 },
});
