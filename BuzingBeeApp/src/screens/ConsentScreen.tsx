import React, { useState } from "react";
import { View, Text, ScrollView, Alert, StyleSheet } from "react-native";
import type { RootProps } from "../navigation";
import { acceptRecordingConsent } from "../device";
import { ScreenView, Button, IconCircle, Icon } from "../components/ui";
import { colors, spacing, radius, font } from "../theme";

type Props = RootProps<"Consent">;

const POINTS: { icon: React.ComponentProps<typeof Icon>["name"]; title: string; body: string }[] = [
  {
    icon: "mic",
    title: "Calls are recorded",
    body: "Business calls with leads are recorded and uploaded to BuzingBee for your team to review.",
  },
  {
    icon: "lock",
    title: "Stored securely",
    body: "Recordings are used only for sales quality, training and record-keeping.",
  },
  {
    icon: "info",
    title: "You must inform the other party",
    body: "By law, tell the person on the call that it is being recorded. By continuing you confirm you will.",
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
      Alert.alert("Could not save consent", e?.message || "Try again");
    } finally {
      setBusy(false);
    }
  };

  return (
    <ScreenView edges={["top", "bottom"]}>
      <ScrollView contentContainerStyle={styles.wrap}>
        <View style={styles.header}>
          <IconCircle name="phone-call" size={64} />
          <Text style={styles.title}>Call recording consent</Text>
          <Text style={styles.lead}>Please review how call recording works before you start.</Text>
        </View>

        <View style={styles.points}>
          {POINTS.map((p) => (
            <View key={p.title} style={styles.point}>
              <IconCircle name={p.icon} size={40} bg={colors.surfaceAlt} fg={colors.brand} />
              <View style={{ flex: 1 }}>
                <Text style={styles.pointTitle}>{p.title}</Text>
                <Text style={styles.pointBody}>{p.body}</Text>
              </View>
            </View>
          ))}
        </View>

        <View style={{ flex: 1 }} />

        <Button label="I understand and agree" icon="check" onPress={accept} loading={busy} />
        <Text style={styles.fine}>This consent is saved for this device.</Text>
      </ScrollView>
    </ScreenView>
  );
}

const styles = StyleSheet.create({
  wrap: { flexGrow: 1, padding: spacing.xl, gap: spacing.xl },
  header: { alignItems: "center", gap: spacing.sm, marginTop: spacing.lg },
  title: { ...font.h1, color: colors.text, textAlign: "center", marginTop: spacing.sm },
  lead: { ...font.body, color: colors.textMuted, textAlign: "center", lineHeight: 21 },
  points: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: spacing.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  point: { flexDirection: "row", gap: spacing.md, alignItems: "flex-start" },
  pointTitle: { ...font.bodyStrong, color: colors.text, marginBottom: 3 },
  pointBody: { ...font.small, color: colors.textMuted, lineHeight: 19 },
  fine: { ...font.small, color: colors.textFaint, textAlign: "center", marginTop: spacing.sm },
});
