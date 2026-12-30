import React, { useEffect, useState } from "react";
import { View, Text, Alert, ScrollView, AppState, PermissionsAndroid } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { BBCapture, type LedgerStatus } from "../capture/BBCapture";
import { Button, EmptyState, Icon } from "../components/ui";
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

      <RecordingCard />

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

// In-app call recording: the app records calls itself (works with Google's Phone
// app too) once the microphone is allowed and "BuzingBee call recording" is on
// in Accessibility settings. The battery step keeps the phone reachable with its screen
// off, so the website's Call button can make it call. Re-checked whenever the app comes back to the front.
function RecordingCard() {
  const { data, refetch } = useQuery({ queryKey: ["recorder"], queryFn: () => BBCapture.recorderStatus() });
  useEffect(() => {
    const sub = AppState.addEventListener("change", (s) => s === "active" && refetch());
    return () => sub.remove();
  }, [refetch]);
  if (!data) return null;

  const allowMic = async () => {
    const res = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.RECORD_AUDIO);
    if (res === PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN) await BBCapture.openAppSettings();
    refetch();
  };

  if (data.accessibility && data.microphone && data.battery) {
    return (
      <View className="mt-7 flex-row items-center gap-3 rounded-2xl bg-card px-4 py-3.5">
        <Icon name="mic" size={20} color={colors.success} />
        <View className="flex-1">
          <Text className="text-[15px] font-semibold text-ink">This phone is ready</Text>
          <Text className="mt-0.5 text-[13px] leading-[18px] text-muted">
            Calls are recorded, and the Call button on the website calls from this phone.
          </Text>
        </View>
      </View>
    );
  }

  return (
    <View className="mt-7 rounded-2xl bg-card px-4 py-4">
      <View className="flex-row items-center gap-2">
        <Icon name="alert-triangle" size={18} color={colors.danger} />
        <Text className="text-[17px] font-bold text-ink">Finish setting up this phone</Text>
      </View>
      <Text className="mt-1.5 text-[14px] leading-[20px] text-muted">
        Three steps, once: for recording work calls and calling from the website.
      </Text>

      <Step done={data.microphone} n={1} title="Allow the microphone">
        <Button label="Allow microphone" icon="mic" small onPress={allowMic} />
      </Step>

      <Step done={data.accessibility} n={2} title="Turn on BuzingBee call recording">
        <Text className="text-[13px] leading-[19px] text-muted">
          In Accessibility, open "Installed apps" (or "Downloaded apps"), tap "BuzingBee call recording" and turn it on.
        </Text>
        <Button
          label="Open Accessibility settings"
          icon="chevron-right"
          small
          style={{ marginTop: 10 }}
          onPress={() => BBCapture.openAccessibilitySettings()}
        />
        <Text className="mt-3 text-[13px] leading-[19px] text-muted">
          Switch greyed out? Open App info, tap the ⋮ menu at the top right, choose "Allow restricted settings", then try
          again.
        </Text>
        <Button
          label="Open App info"
          variant="secondary"
          small
          style={{ marginTop: 10 }}
          onPress={() => BBCapture.openAppSettings()}
        />
      </Step>

      <Step done={data.battery} n={3} title="Let BuzingBee run in the background">
        <Text className="text-[13px] leading-[19px] text-muted">
          So the Call button on the website reaches this phone when its screen is off.
        </Text>
        <Button label="Allow" icon="check" small style={{ marginTop: 10 }} onPress={() => BBCapture.askBattery()} />
      </Step>
    </View>
  );
}

function Step({ done, n, title, children }: { done: boolean; n: number; title: string; children: React.ReactNode }) {
  return (
    <View className="mt-4 flex-row gap-3">
      <View
        className="h-6 w-6 items-center justify-center rounded-full"
        style={{ backgroundColor: done ? colors.success : colors.brand }}
      >
        {done ? <Icon name="check" size={14} color="#fff" /> : <Text className="text-[12px] font-bold text-white">{n}</Text>}
      </View>
      <View className="flex-1">
        <Text className={`text-[15px] font-semibold ${done ? "text-muted line-through" : "text-ink"}`}>{title}</Text>
        {!done && <View className="mt-2 items-start">{children}</View>}
      </View>
    </View>
  );
}
