import React, { useState } from "react";
import { View, Text, ScrollView, Pressable, Linking, TextInput, Alert } from "react-native";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { RootProps } from "../navigation";
import { getLead, logOutcome, listCalls, listServices } from "../api/mobile";
import { useCallFlow } from "../useCallFlow";
import { Loader, Icon } from "../components/ui";
import { TEMP_LABEL, dueSoon } from "../components/LeadRow";
import { colors, tempTone } from "../theme";
import { callSummary } from "../callResult";

type Props = RootProps<"LeadDetail">;

const OUTCOMES: { key: string; label: string }[] = [
  { key: "connected", label: "Connected" },
  { key: "no-answer", label: "No answer" },
  { key: "busy", label: "Busy" },
  { key: "wrong-number", label: "Wrong number" },
  { key: "switched-off", label: "Switched off" },
];
const OUTCOME_LABEL = Object.fromEntries(OUTCOMES.map((o) => [o.key, o.label]));

const fmtWhen = (iso: string) =>
  new Date(iso).toLocaleString(undefined, { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
const sentence = (s: string) => (s ? s[0].toUpperCase() + s.slice(1).replace(/-/g, " ") : "");

export default function LeadDetailScreen({ route }: Props) {
  const { id } = route.params;
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ["lead", id], queryFn: () => getLead(id) });
  const { data: products } = useQuery({ queryKey: ["services"], queryFn: listServices, staleTime: 60 * 60_000 });
  const { data: callsData } = useQuery({ queryKey: ["lead-calls", id], queryFn: () => listCalls({ leadId: id, limit: 20 }) });
  const { call } = useCallFlow();
  const [note, setNote] = useState("");

  const mutation = useMutation({
    mutationFn: (outcome: string) => logOutcome(id, { outcome, note }),
    onSuccess: (_d, outcome) => {
      setNote("");
      qc.invalidateQueries({ queryKey: ["lead", id] });
      qc.invalidateQueries({ queryKey: ["lead-calls", id] });
      qc.invalidateQueries({ queryKey: ["leads"] });
      Alert.alert("Call logged", `Saved as "${OUTCOME_LABEL[outcome]}".`);
    },
    onError: (e: any) => Alert.alert("Call not logged", e?.message || "Check your connection and try again."),
  });

  if (isLoading || !data) return <Loader />;
  const lead = data.lead;
  const tone = tempTone[lead.temperature] ?? tempTone["not-qualified"];
  const due = dueSoon(lead.nextFollowUpAt);
  const calls = callsData?.calls ?? [];
  const activities = (lead.activities ?? []).slice().reverse();

  const dial = () => lead.phone && call({ id: lead._id, label: lead.businessName, phone: lead.phone });
  const whatsapp = () => {
    const d = lead.phone.replace(/\D/g, "");
    if (d) Linking.openURL(`https://wa.me/${d.length === 10 ? `91${d}` : d}`);
  };

  // Stage, lead ID and next follow-up, as short facts under the name.
  const facts = [
    sentence(lead.stage),
    lead.leadId,
    due && (due.overdue ? `Follow-up ${due.label}` : `Follow-up ${due.label.toLowerCase()}`),
  ].filter(Boolean) as string[];

  return (
    <>
      <ScrollView className="flex-1 bg-bg" contentContainerClassName="px-5 pb-10 pt-4">
        {/* Who */}
        <Text className="text-[28px] font-extrabold leading-[34px] tracking-tight text-ink">{lead.businessName}</Text>
        <Text className="mt-1 text-[15px] text-muted">
          <Text className="font-semibold" style={{ color: tone.fg }}>
            {TEMP_LABEL[lead.temperature] ?? "Not qualified"}
          </Text>
          {lead.contactPerson && lead.contactPerson !== lead.businessName ? `, ${lead.contactPerson}` : ""}
        </Text>
        <View className="mt-3 flex-row flex-wrap gap-x-4 gap-y-1">
          {facts.map((f) => (
            <Text
              key={f}
              className="text-[13px] font-semibold"
              style={{ color: due?.overdue && f.startsWith("Follow-up") ? colors.danger : colors.textMuted }}
            >
              {f}
            </Text>
          ))}
        </View>
        {lead.services?.length ? (
          <Text className="mt-2 text-[15px] text-ink">
            <Text className="text-muted">Needs </Text>
            {lead.services.map((v) => products?.find((p) => p.value === v)?.label ?? v).join(", ")}
          </Text>
        ) : null}

        {/* Reach them */}
        {lead.phone ? (
          <>
            <View className="mt-5 flex-row gap-2.5">
              <Pressable
                onPress={dial}
                className="flex-1 flex-row items-center justify-center gap-2 rounded-xl bg-brand py-3.5 active:opacity-85"
              >
                <Icon name="phone" size={18} color="#fff" />
                <Text className="text-[15px] font-bold text-white">Call</Text>
              </Pressable>
              <Pressable
                onPress={whatsapp}
                className="flex-1 flex-row items-center justify-center gap-2 rounded-xl bg-card py-3.5 active:bg-hair"
              >
                <Icon name="message-circle" size={18} color={colors.text} />
                <Text className="text-[15px] font-bold text-ink">WhatsApp</Text>
              </Pressable>
            </View>
            <Text className="mt-2 text-center text-[13px] text-faint" selectable>
              {lead.phone}
            </Text>
          </>
        ) : (
          <Text className="mt-5 text-[14px] text-muted">No phone number on this lead.</Text>
        )}

        {/* Log a call by hand (calls made from the app prompt for this themselves) */}
        <SectionTitle title="Log a call" />
        <View className="rounded-2xl bg-card p-4">
          <TextInput
            className="min-h-[56px] border-b border-hair pb-3 text-[15px] text-ink"
            placeholder="What was said? (optional)"
            placeholderTextColor={colors.textFaint}
            value={note}
            onChangeText={setNote}
            multiline
            textAlignVertical="top"
          />
          <Text className="mb-2.5 mt-3 text-[13px] text-muted">Pick what happened to save it</Text>
          <View className="flex-row flex-wrap gap-2">
            {OUTCOMES.map((o) => (
              <Pressable
                key={o.key}
                disabled={mutation.isPending}
                onPress={() => mutation.mutate(o.key)}
                className={`rounded-full bg-bg px-3.5 py-2 active:bg-hair ${mutation.isPending ? "opacity-50" : ""}`}
              >
                <Text className="text-[14px] font-semibold text-ink">{o.label}</Text>
              </Pressable>
            ))}
          </View>
        </View>

        {/* Calls the phone captured */}
        <SectionTitle title="Calls" count={calls.length} />
        {calls.length === 0 ? (
          <Text className="text-[14px] text-muted">No calls recorded with this lead yet.</Text>
        ) : (
          <View className="overflow-hidden rounded-2xl bg-card">
            {calls.map((c, i) => {
              const sum = callSummary(c);
              return (
                <View
                  key={c.id}
                  className={`flex-row items-center gap-3 px-4 py-3 ${i < calls.length - 1 ? "border-b border-hair" : ""}`}
                >
                  <Icon
                    name={c.direction === "outbound" ? "phone-outgoing" : c.direction === "inbound" ? "phone-incoming" : "phone-missed"}
                    size={16}
                    color={sum.color}
                  />
                  <View className="flex-1">
                    <Text className="text-[15px] text-muted">
                      <Text className="font-semibold" style={{ color: sum.color }}>
                        {sum.label}
                      </Text>
                      , {sum.detail}
                    </Text>
                    <Text className="mt-0.5 text-[13px] text-muted">
                      {fmtWhen(c.startedAt)}
                      {c.outcome ? `, ${(OUTCOME_LABEL[c.outcome] ?? c.outcome).toLowerCase()}` : ""}
                    </Text>
                  </View>
                  {c.recording?.ready && <Icon name="headphones" size={16} color={colors.brandDark} />}
                </View>
              );
            })}
          </View>
        )}

        {/* Notes and changes, newest first */}
        <SectionTitle title="Activity" count={activities.length} />
        {activities.length === 0 ? (
          <Text className="text-[14px] text-muted">Nothing logged on this lead yet.</Text>
        ) : (
          <View className="overflow-hidden rounded-2xl bg-card">
            {activities.map((a, i) => (
              <View key={a._id} className={`px-4 py-3 ${i < activities.length - 1 ? "border-b border-hair" : ""}`}>
                <Text className="text-[15px] font-semibold text-ink">{sentence(a.type)}</Text>
                {a.note ? <Text className="mt-0.5 text-[14px] leading-[20px] text-ink">{a.note}</Text> : null}
                <Text className="mt-1 text-[12px] text-faint">
                  {a.byName}, {fmtWhen(a.at)}
                </Text>
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </>
  );
}

function SectionTitle({ title, count }: { title: string; count?: number }) {
  return (
    <Text className="mb-2 mt-7 text-[15px] font-bold text-ink">
      {title}
      {count ? <Text className="font-normal text-muted"> {count}</Text> : null}
    </Text>
  );
}
