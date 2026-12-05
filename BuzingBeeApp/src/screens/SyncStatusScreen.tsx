import React, { useState } from "react";
import { View, Text, Alert, StyleSheet, ScrollView } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { BBCapture, type LedgerStatus } from "../capture/BBCapture";
import { Card, Button, Badge, IconCircle, EmptyState, Icon } from "../components/ui";
import { colors, spacing, radius, font } from "../theme";

type IconName = React.ComponentProps<typeof Icon>["name"];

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
      Alert.alert("Sync failed", e?.message || "Try again");
    } finally {
      setSyncing(false);
    }
  };

  if (!BBCapture.available) {
    return (
      <View style={styles.screen}>
        <EmptyState
          icon="smartphone"
          title="Capture not active here"
          subtitle="Call capture runs only on the managed Android build, not in Expo Go or on iOS."
        />
      </View>
    );
  }

  const configured = data?.configured ?? false;

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.wrap}>
      <View style={styles.tiles}>
        <Tile icon="upload-cloud" label="Pending" value={data?.pending ?? 0} tint={colors.infoTint} fg={colors.info} />
        <Tile icon="check-circle" label="Uploaded" value={data?.uploaded ?? 0} tint={colors.successTint} fg={colors.success} />
        <Tile
          icon="alert-triangle"
          label="Quarantined"
          value={data?.quarantined ?? 0}
          tint={colors.dangerTint}
          fg={colors.danger}
        />
      </View>

      <Card style={styles.statusCard}>
        <IconCircle name={configured ? "wifi" : "wifi-off"} fg={configured ? colors.success : colors.textFaint} bg={configured ? colors.successTint : colors.surfaceAlt} />
        <View style={{ flex: 1 }}>
          <Text style={styles.statusTitle}>{configured ? "Syncing active" : "Not configured yet"}</Text>
          <Text style={styles.statusSub}>
            {configured
              ? "This phone uploads captured calls in the background."
              : "Sign in to start syncing captured calls."}
          </Text>
        </View>
      </Card>

      <Button label="Sync now" icon="refresh-cw" onPress={syncNow} loading={syncing} />
    </ScrollView>
  );
}

function Tile({ icon, label, value, tint, fg }: { icon: IconName; label: string; value: number; tint: string; fg: string }) {
  return (
    <View style={styles.tile}>
      <View style={[styles.tileIcon, { backgroundColor: tint }]}>
        <Icon name={icon} size={18} color={fg} />
      </View>
      <Text style={styles.tileValue}>{value}</Text>
      <Text style={styles.tileLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  wrap: { padding: spacing.lg, gap: spacing.lg },
  tiles: { flexDirection: "row", gap: spacing.md },
  tile: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.md,
    alignItems: "center",
    gap: 6,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  tileIcon: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center" },
  tileValue: { ...font.h1, color: colors.text, fontSize: 24 },
  tileLabel: { ...font.small, color: colors.textMuted },
  statusCard: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  statusTitle: { ...font.h3, color: colors.text },
  statusSub: { ...font.small, color: colors.textMuted, marginTop: 2, lineHeight: 18 },
});
