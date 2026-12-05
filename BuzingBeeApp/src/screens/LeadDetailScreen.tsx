import React, { useState } from "react";
import { View, Text, ScrollView, Pressable, Linking, TextInput, Alert, StyleSheet } from "react-native";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { RootProps } from "../navigation";
import { getLead, logOutcome, listCalls } from "../api/mobile";
import { useCallFlow } from "../useCallFlow";
import { Avatar, Badge, Card, SectionHeader, Loader, Icon } from "../components/ui";
import { colors, spacing, radius, font, tempTone } from "../theme";

type Props = RootProps<"LeadDetail">;
type IconName = React.ComponentProps<typeof Icon>["name"];

const OUTCOMES: { key: string; label: string; icon: IconName }[] = [
  { key: "connected", label: "Connected", icon: "check-circle" },
  { key: "no-answer", label: "No answer", icon: "phone-missed" },
  { key: "busy", label: "Busy", icon: "phone-off" },
  { key: "wrong-number", label: "Wrong number", icon: "slash" },
  { key: "switched-off", label: "Switched off", icon: "power" },
];

const fmtDuration = (s: number) => (s >= 60 ? `${Math.floor(s / 60)}m ${s % 60}s` : `${s}s`);
const fmtWhen = (iso: string) =>
  new Date(iso).toLocaleString(undefined, { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

export default function LeadDetailScreen({ route }: Props) {
  const { id } = route.params;
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ["lead", id], queryFn: () => getLead(id) });
  const { data: callsData } = useQuery({ queryKey: ["lead-calls", id], queryFn: () => listCalls({ leadId: id, limit: 20 }) });
  const { call, sheet } = useCallFlow();
  const [note, setNote] = useState("");

  const mutation = useMutation({
    mutationFn: (outcome: string) => logOutcome(id, { outcome, note }),
    onSuccess: () => {
      setNote("");
      qc.invalidateQueries({ queryKey: ["lead", id] });
      qc.invalidateQueries({ queryKey: ["lead-calls", id] });
      qc.invalidateQueries({ queryKey: ["leads"] });
      Alert.alert("Call logged");
    },
    onError: (e: any) => Alert.alert("Failed", e?.message || "Try again"),
  });

  if (isLoading || !data) return <Loader />;
  const lead = data.lead;
  const tone = tempTone[lead.temperature] || tempTone["not-qualified"];
  const calls = callsData?.calls ?? [];
  const activities = (lead.activities ?? []).slice().reverse();

  const dial = () => lead.phone && call({ id: lead._id, label: lead.businessName, phone: lead.phone });
  const whatsapp = () => {
    const d = lead.phone.replace(/\D/g, "");
    if (d) Linking.openURL(`https://wa.me/${d.length === 10 ? `91${d}` : d}`);
  };

  return (
    <>
    <ScrollView contentContainerStyle={styles.wrap}>
      {/* Header */}
      <Card style={styles.headerCard}>
        <View style={styles.headerTop}>
          <Avatar name={lead.businessName} size={52} />
          <View style={{ flex: 1 }}>
            <Text style={styles.name}>{lead.businessName}</Text>
            <Text style={styles.contact}>{lead.contactPerson || "No contact person"}</Text>
          </View>
        </View>
        <View style={styles.badges}>
          <Badge label={lead.temperature} fg={tone.fg} bg={tone.bg} />
          <Badge label={lead.stage} fg={colors.textMuted} bg={colors.surfaceAlt} />
          {lead.leadId ? <Badge label={lead.leadId} fg={colors.info} bg={colors.infoTint} /> : null}
        </View>
        {!!lead.phone && (
          <View style={styles.actions}>
            <Pressable style={styles.action} onPress={dial}>
              <Icon name="phone" size={18} color={colors.onBrand} />
              <Text style={styles.actionText}>Call</Text>
            </Pressable>
            <Pressable style={[styles.action, styles.actionAlt]} onPress={whatsapp}>
              <Icon name="message-circle" size={18} color={colors.brand} />
              <Text style={[styles.actionText, { color: colors.brand }]}>WhatsApp</Text>
            </Pressable>
          </View>
        )}
        <Text style={styles.phoneLine}>{lead.phone || "No phone number"}</Text>
      </Card>

      {/* Log a call */}
      <Card>
        <SectionHeader title="Log a call" />
        <TextInput
          style={styles.note}
          placeholder="Add a note (optional)…"
          placeholderTextColor={colors.textFaint}
          value={note}
          onChangeText={setNote}
          multiline
        />
        <Text style={styles.hint}>Tap the outcome to log it</Text>
        <View style={styles.outcomes}>
          {OUTCOMES.map((o) => (
            <Pressable
              key={o.key}
              style={styles.outcome}
              android_ripple={{ color: colors.brandTint }}
              disabled={mutation.isPending}
              onPress={() => mutation.mutate(o.key)}
            >
              <Icon name={o.icon} size={14} color={colors.brand} />
              <Text style={styles.outcomeText}>{o.label}</Text>
            </Pressable>
          ))}
        </View>
      </Card>

      {/* Captured calls */}
      <Card>
        <SectionHeader
          title="Call history"
          action={calls.length ? <Text style={styles.count}>{calls.length}</Text> : undefined}
        />
        {calls.length === 0 ? (
          <Text style={styles.emptyLine}>No captured calls yet.</Text>
        ) : (
          calls.map((c, i) => (
            <View key={c.id} style={[styles.callRow, i < calls.length - 1 && styles.divider]}>
              <View
                style={[
                  styles.callIcon,
                  { backgroundColor: c.direction === "missed" ? colors.dangerTint : colors.surfaceAlt },
                ]}
              >
                <Icon
                  name={c.direction === "inbound" ? "phone-incoming" : c.direction === "missed" ? "phone-missed" : "phone-outgoing"}
                  size={15}
                  color={c.direction === "missed" ? colors.danger : colors.textMuted}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.callTitle}>
                  {c.direction === "missed" ? "Missed" : `${c.direction === "inbound" ? "Incoming" : "Outgoing"} · ${fmtDuration(c.durationSec)}`}
                </Text>
                <Text style={styles.callMeta}>
                  {fmtWhen(c.startedAt)}
                  {c.outcome ? ` · ${c.outcome}` : ""}
                </Text>
              </View>
              {c.recording?.ready && <Icon name="headphones" size={16} color={colors.brand} />}
            </View>
          ))
        )}
      </Card>

      {/* Activity timeline */}
      <Card>
        <SectionHeader title="Activity" />
        {activities.length === 0 ? (
          <Text style={styles.emptyLine}>No activity logged yet.</Text>
        ) : (
          activities.map((a, i) => (
            <View key={a._id} style={styles.timelineRow}>
              <View style={styles.timelineCol}>
                <View style={styles.dot} />
                {i < activities.length - 1 && <View style={styles.line} />}
              </View>
              <View style={{ flex: 1, paddingBottom: spacing.lg }}>
                <Text style={styles.actType}>{a.type}</Text>
                {a.note ? <Text style={styles.actNote}>{a.note}</Text> : null}
                <Text style={styles.actBy}>
                  {a.byName} · {fmtWhen(a.at)}
                </Text>
              </View>
            </View>
          ))
        )}
      </Card>
    </ScrollView>
    {sheet}
    </>
  );
}

const styles = StyleSheet.create({
  wrap: { padding: spacing.lg, gap: spacing.md, paddingBottom: spacing.xxl },
  headerCard: { gap: spacing.md },
  headerTop: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  name: { ...font.h2, color: colors.text },
  contact: { ...font.body, color: colors.textMuted, marginTop: 2 },
  badges: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  actions: { flexDirection: "row", gap: spacing.md, marginTop: spacing.xs },
  action: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
    backgroundColor: colors.brand,
    borderRadius: radius.md,
    paddingVertical: 13,
  },
  actionAlt: { backgroundColor: colors.brandTint },
  actionText: { color: colors.onBrand, fontWeight: "700", fontSize: 15 },
  phoneLine: { ...font.small, color: colors.textFaint, textAlign: "center" },
  note: {
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: radius.md,
    padding: spacing.md,
    minHeight: 60,
    fontSize: 15,
    color: colors.text,
    textAlignVertical: "top",
  },
  hint: { ...font.small, color: colors.textFaint, marginTop: spacing.md, marginBottom: spacing.sm },
  outcomes: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  outcome: {
    overflow: "hidden", // clip the press ripple to the rounded shape
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderWidth: 1,
    borderColor: colors.brand,
    borderRadius: radius.pill,
    paddingVertical: 8,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.surface,
  },
  outcomeText: { color: colors.brand, fontWeight: "600", fontSize: 13 },
  count: { ...font.label, color: colors.textFaint },
  emptyLine: { ...font.body, color: colors.textFaint },
  callRow: { flexDirection: "row", alignItems: "center", gap: spacing.md, paddingVertical: spacing.sm },
  divider: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
  callIcon: { width: 34, height: 34, borderRadius: 17, alignItems: "center", justifyContent: "center" },
  callTitle: { ...font.bodyStrong, color: colors.text },
  callMeta: { ...font.small, color: colors.textMuted, marginTop: 1 },
  timelineRow: { flexDirection: "row", gap: spacing.md },
  timelineCol: { alignItems: "center", width: 12 },
  dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.brand, marginTop: 4 },
  line: { flex: 1, width: 2, backgroundColor: colors.border, marginVertical: 2 },
  actType: { ...font.label, color: colors.textMuted, textTransform: "capitalize" },
  actNote: { ...font.body, color: colors.text, marginTop: 2 },
  actBy: { ...font.small, color: colors.textFaint, marginTop: 3 },
});
