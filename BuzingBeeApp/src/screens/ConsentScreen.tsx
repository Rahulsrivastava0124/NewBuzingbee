import React, { useState } from "react";
import { View, Text, ScrollView, Alert } from "react-native";
import type { RootProps } from "../navigation";
import { acceptRecordingConsent } from "../device";
import { ScreenView, Button } from "../components/ui";

type Props = RootProps<"Consent">;

const POINTS: { title: string; body: string }[] = [
  {
    title: "Your calls with leads are recorded",
    body: "Recordings upload to BuzingBee so your team can review them.",
  },
  {
    title: "Recordings stay private",
    body: "They are used only for sales quality, training and records.",
  },
  {
    title: "Your location is shared",
    body: "The phone sends its location to your manager with each check-in, about every 15 minutes, while the app runs.",
  },
  {
    title: "Tell the other person",
    body: "The law requires you to say the call is being recorded. Agreeing here confirms you will.",
  },
];

// Shown once per device before any call recording is uploaded.
export default function ConsentScreen({ navigation }: Props) {
  const [busy, setBusy] = useState(false);

  const accept = async () => {
    setBusy(true);
    try {
      await acceptRecordingConsent();
      navigation.reset({ index: 0, routes: [{ name: "Main" }] });
    } catch (e: any) {
      Alert.alert("Agreement not saved", e?.message || "Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <ScreenView edges={["top", "bottom"]}>
      <ScrollView contentContainerClassName="grow px-5 pb-6 pt-10">
        <Text className="text-[30px] font-extrabold leading-[36px] tracking-tight text-ink">
          Before your first call
        </Text>
        <Text className="mt-2 text-[15px] leading-[22px] text-muted">
          This app records business calls and shares this phone's location. Read how it works, then agree to continue.
        </Text>

        <View className="mt-7 overflow-hidden rounded-2xl bg-card">
          {POINTS.map((p, i) => (
            <View key={p.title} className={`px-4 py-3.5 ${i < POINTS.length - 1 ? "border-b border-hair" : ""}`}>
              <Text className="text-[15px] font-semibold text-ink">{p.title}</Text>
              <Text className="mt-0.5 text-[14px] leading-[20px] text-muted">{p.body}</Text>
            </View>
          ))}
        </View>

        <View className="flex-1" />

        <View className="mt-8">
          <Button label="I agree" onPress={accept} loading={busy} />
        </View>
        <Text className="mt-2.5 text-center text-[13px] text-faint">You only need to agree once on this phone.</Text>
      </ScrollView>
    </ScreenView>
  );
}
