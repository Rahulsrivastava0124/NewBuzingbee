import React, { useState } from "react";
import { View, Text, Pressable, Alert, StyleSheet } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { BBCapture, type LedgerStatus } from "../capture/BBCapture";

// Shows the capture ledger so an agent (or ops) can tell the phone is actually
// syncing. "Sync now" forces a pass. If capture isn't available (iOS / native
// core not built in yet), says so plainly.
export default function SyncStatusScreen() {
  const [syncing, setSyncing] = useState(false);
  const { data, refetch } = useQuery<LedgerStatus>({
    queryKey: ["ledger"],
    queryFn: () => BBCapture.getLedgerStatus(),
  });

  const syncNow = async () => {
    setSyncing(true);
    try {
      await BBCapture.syncNow();
      await refetch();
    } catch (e: any) {
      Alert.alert("Sync failed", e?.message || "Try again");
    } finally {
      setSyncing(false);
    }
  };

  if (!BBCapture.available) {
    return (
      <View style={styles.wrap}>
        <Text style={styles.note}>
          Call capture runs only on the managed Android build. It isn't active on this device.
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.wrap}>
      <Row label="Pending upload" value={data?.pending ?? 0} />
      <Row label="Uploaded" value={data?.uploaded ?? 0} />
      <Row label="Quarantined" value={data?.quarantined ?? 0} warn />
      <Pressable style={[styles.btn, syncing && styles.disabled]} onPress={syncNow} disabled={syncing}>
        <Text style={styles.btnText}>{syncing ? "Syncing…" : "Sync now"}</Text>
      </Pressable>
      {!data?.configured && (
        <Text style={styles.note}>Not configured yet — sign in to start syncing.</Text>
      )}
    </View>
  );
}

function Row({ label, value, warn }: { label: string; value: number; warn?: boolean }) {
  return (
    <View style={styles.row}>
      <Text style={styles.label}>{label}</Text>
      <Text style={[styles.value, warn && value > 0 && styles.warn]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, padding: 24, gap: 8 },
  row: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: "#eee" },
  label: { fontSize: 16, color: "#333" },
  value: { fontSize: 16, fontWeight: "700" },
  warn: { color: "#e5484d" },
  btn: { backgroundColor: "#e08a2a", borderRadius: 10, padding: 16, alignItems: "center", marginTop: 24 },
  disabled: { opacity: 0.6 },
  btnText: { color: "#fff", fontWeight: "700", fontSize: 16 },
  note: { color: "#888", marginTop: 16, lineHeight: 20 },
});
