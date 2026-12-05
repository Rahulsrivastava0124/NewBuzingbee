import React, { useState } from "react";
import { View, Text, ScrollView, Pressable, Linking, TextInput, Alert, StyleSheet, ActivityIndicator } from "react-native";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { RootStackParamList } from "../App";
import { getLead, logOutcome, listCalls } from "../api/mobile";

type Props = NativeStackScreenProps<RootStackParamList, "LeadDetail">;

const OUTCOMES = ["connected", "no-answer", "busy", "wrong-number", "switched-off"];
const fmtDuration = (s: number) => (s >= 60 ? `${Math.floor(s / 60)}m ${s % 60}s` : `${s}s`);

export default function LeadDetailScreen({ route }: Props) {
  const { id } = route.params;
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ["lead", id], queryFn: () => getLead(id) });
  const { data: callsData } = useQuery({ queryKey: ["lead-calls", id], queryFn: () => listCalls({ leadId: id, limit: 20 }) });
  const [note, setNote] = useState("");

  const mutation = useMutation({
    mutationFn: (outcome: string) => logOutcome(id, { outcome, note }),
    onSuccess: () => {
      setNote("");
      qc.invalidateQueries({ queryKey: ["lead", id] });
      qc.invalidateQueries({ queryKey: ["lead-calls", id] });
      qc.invalidateQueries({ queryKey: ["leads"] });
      Alert.alert("Logged");
    },
    onError: (e: any) => Alert.alert("Failed", e?.message || "Try again"),
  });

  if (isLoading || !data) {
    return (
      <View style={styles.center}>
        <ActivityIndicator />
      </View>
    );
  }
  const lead = data.lead;

  return (
    <ScrollView contentContainerStyle={{ padding: 16 }}>
      <Text style={styles.name}>{lead.businessName}</Text>
      <Text style={styles.meta}>{lead.contactPerson || "—"}</Text>
      <Pressable onPress={() => lead.phone && Linking.openURL(`tel:${lead.phone.replace(/\s/g, "")}`)}>
        <Text style={styles.phone}>{lead.phone || "no phone"}</Text>
      </Pressable>
      <Text style={styles.stage}>Stage: {lead.stage} · {lead.temperature}</Text>

      <Text style={styles.section}>Log a call</Text>
      <TextInput style={styles.input} placeholder="Note (optional)" value={note} onChangeText={setNote} multiline />
      <View style={styles.outcomes}>
        {OUTCOMES.map((o) => (
          <Pressable key={o} style={styles.outcome} disabled={mutation.isPending} onPress={() => mutation.mutate(o)}>
            <Text style={styles.outcomeText}>{o}</Text>
          </Pressable>
        ))}
      </View>

      <Text style={styles.section}>Call history</Text>
      {(callsData?.calls ?? []).length === 0 ? (
        <Text style={styles.actBy}>No captured calls yet.</Text>
      ) : (
        (callsData?.calls ?? []).map((c) => (
          <View key={c.id} style={styles.activity}>
            <Text style={styles.actType}>
              {c.direction === "inbound" ? "↓ inbound" : "↑ outbound"} · {fmtDuration(c.durationSec)}
              {c.recording?.ready ? " · 🎧" : ""}
            </Text>
            <Text style={styles.actBy}>{new Date(c.startedAt).toLocaleString()}{c.outcome ? ` · ${c.outcome}` : ""}</Text>
          </View>
        ))
      )}

      <Text style={styles.section}>Recent activity</Text>
      {(lead.activities ?? []).slice().reverse().map((a) => (
        <View key={a._id} style={styles.activity}>
          <Text style={styles.actType}>{a.type}</Text>
          <Text style={styles.actNote}>{a.note || "—"}</Text>
          <Text style={styles.actBy}>{a.byName} · {new Date(a.at).toLocaleString()}</Text>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  name: { fontSize: 22, fontWeight: "800" },
  meta: { color: "#666", marginTop: 2 },
  phone: { color: "#e08a2a", fontSize: 16, marginTop: 8, fontWeight: "600" },
  stage: { color: "#888", marginTop: 8 },
  section: { fontWeight: "700", marginTop: 24, marginBottom: 8, fontSize: 16 },
  input: { borderWidth: 1, borderColor: "#ddd", borderRadius: 10, padding: 12, minHeight: 44 },
  outcomes: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 10 },
  outcome: { borderWidth: 1, borderColor: "#e08a2a", borderRadius: 8, paddingVertical: 8, paddingHorizontal: 12 },
  outcomeText: { color: "#e08a2a", fontWeight: "600" },
  activity: { paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: "#eee" },
  actType: { fontWeight: "700", textTransform: "uppercase", fontSize: 12, color: "#555" },
  actNote: { marginTop: 2 },
  actBy: { color: "#999", fontSize: 12, marginTop: 2 },
});
