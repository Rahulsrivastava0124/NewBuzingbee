import React, { useState } from "react";
import { View, Text, Alert, ScrollView } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { BBCapture, type LedgerStatus } from "../capture/BBCapture";
import { Button, EmptyState } from "../components/ui";
import { colors } from "../theme";

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

// Shows the capture ledger so an agent (or ops) can tell the phone is actually
// syncing. "Sync now" forces a pass. If capture isn't available (Expo Go / iOS /
// native core not built in), says so plainly.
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
      Alert.alert("Sync didn't finish", e?.message || "Check your connection and try again.");
    } finally {
      setSyncing(false);
    }
  };

  if (!BBCapture.available) {
    return (
      <View className="flex-1 bg-bg">
        <EmptyState
          icon="smartphone"
          title="Call capture is off here"
          subtitle="Calls are captured only in the company Android app, not in Expo Go or on iPhone."
        />
      </View>
    );
  }

  const configured = data?.configured ?? false;
  const pending = data?.pending ?? 0;
  const uploaded = data?.uploaded ?? 0;
  const failed = data?.quarantined ?? 0;

  // One plain sentence about the state of this phone: the big thing on the screen.
  const [headline, detail] = !configured
    ? ["Not set up yet", "Sign in again to start sending calls from this phone."]
    : pending > 0
      ? [`${plural(pending, "call")} waiting`, "They upload in the background when the phone is online."]
      : ["Up to date", "Every captured call from this phone has been uploaded."];

  return (
    <ScrollView className="flex-1 bg-bg" contentContainerClassName="px-5 pb-10 pt-6">
      <View className="flex-row items-center gap-2">
        <View
          className="h-2.5 w-2.5 rounded-full"
          style={{ backgroundColor: !configured ? colors.textFaint : pending > 0 ? colors.brand : colors.success }}
        />
        <Text className="text-[28px] font-extrabold leading-[34px] tracking-tight text-ink">{headline}</Text>
      </View>
      <Text className="mt-1.5 text-[15px] leading-[21px] text-muted">{detail}</Text>

      <View className="mt-7 overflow-hidden rounded-2xl bg-card">
        <CountRow label="Waiting to upload" value={pending} />
        <CountRow label="Uploaded" value={uploaded} />
        <CountRow
          label="Couldn't upload"
          value={failed}
          note={failed > 0 ? "These failed several times. Your manager sees them on the Field phones page." : undefined}
          alert={failed > 0}
          last
        />
      </View>

      <View className="mt-6">
        <Button label="Sync now" icon="refresh-cw" onPress={syncNow} loading={syncing} />
      </View>
    </ScrollView>
  );
}

function CountRow({
  label,
  value,
  note,
  alert,
  last,
}: {
  label: string;
  value: number;
  note?: string;
  alert?: boolean;
  last?: boolean;
}) {
  return (
    <View className={`px-4 py-3.5 ${last ? "" : "border-b border-hair"}`}>
      <View className="flex-row items-center">
        <Text className="flex-1 text-[15px] text-ink">{label}</Text>
        <Text
          className="text-[17px] font-bold"
          style={{ color: alert ? colors.danger : colors.text, fontVariant: ["tabular-nums"] }}
        >
          {value}
        </Text>
      </View>
      {note && <Text className="mt-1 text-[13px] leading-[18px] text-muted">{note}</Text>}
    </View>
  );
}
