import React from "react";
import { View, Text, FlatList, Pressable, Alert, StyleSheet } from "react-native";
import { useInfiniteQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { TabProps } from "../navigation";
import { listCalls, convertCallToLead } from "../api/mobile";
import type { CallRow } from "../types";
import { Badge, EmptyState, Loader, Icon } from "../components/ui";
import { colors, spacing, radius, font, shadow } from "../theme";

type Props = TabProps<"Calls">;

const fmtDuration = (s: number) => (s >= 60 ? `${Math.floor(s / 60)}m ${s % 60}s` : `${s}s`);
const fmtWhen = (iso: string) =>
  new Date(iso).toLocaleString(undefined, { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

export default function RecentCallsScreen({ navigation }: Props) {
  const qc = useQueryClient();
  const { data, isLoading, fetchNextPage, hasNextPage, isFetchingNextPage, refetch, isRefetching } =
    useInfiniteQuery({
      queryKey: ["calls"],
      initialPageParam: undefined as string | undefined,
      queryFn: ({ pageParam }) => listCalls({ cursor: pageParam, limit: 30 }),
      getNextPageParam: (last) => last.nextCursor ?? undefined,
    });

  const calls: CallRow[] = data?.pages.flatMap((p) => p.calls) ?? [];

  const convert = useMutation({
    mutationFn: (call: CallRow) => convertCallToLead({ phone: call.phone, callRecordId: call.id }),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ["calls"] });
      qc.invalidateQueries({ queryKey: ["leads"] });
      navigation.navigate("LeadDetail", { id: res.lead._id });
    },
    onError: (e: any) => Alert.alert("Failed", e?.message || "Try again"),
  });

  const renderItem = ({ item }: { item: CallRow }) => {
    const missed = item.direction === "missed";
    return (
      <View style={styles.card}>
        <View
          style={[styles.icon, { backgroundColor: missed ? colors.dangerTint : colors.surfaceAlt }]}
        >
          <Icon
            name={item.direction === "inbound" ? "phone-incoming" : missed ? "phone-missed" : "phone-outgoing"}
            size={17}
            color={missed ? colors.danger : colors.textMuted}
          />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.phone} numberOfLines={1}>
            {item.phone || "Unknown number"}
          </Text>
          <Text style={styles.meta} numberOfLines={1}>
            {fmtWhen(item.startedAt)} · {fmtDuration(item.durationSec)}
            {item.recording?.ready ? "  🎧" : ""}
          </Text>
        </View>
        {item.lead ? (
          <Pressable onPress={() => navigation.navigate("LeadDetail", { id: item.lead!.id })} hitSlop={6}>
            <Badge label={item.lead.leadId} icon="user" fg={colors.info} bg={colors.infoTint} />
          </Pressable>
        ) : (
          <Pressable
            style={styles.convert}
            android_ripple={{ color: "rgba(255,255,255,0.25)" }}
            disabled={convert.isPending}
            onPress={() => convert.mutate(item)}
          >
            <Icon name="user-plus" size={14} color={colors.onBrand} />
            <Text style={styles.convertText}>Convert</Text>
          </Pressable>
        )}
      </View>
    );
  };

  if (isLoading) return <Loader />;

  return (
    <FlatList
      style={{ backgroundColor: colors.bg }}
      data={calls}
      keyExtractor={(c) => c.id}
      renderItem={renderItem}
      contentContainerStyle={styles.content}
      onEndReached={() => hasNextPage && fetchNextPage()}
      onEndReachedThreshold={0.4}
      onRefresh={refetch}
      refreshing={isRefetching}
      ListEmptyComponent={
        <EmptyState
          icon="phone"
          title="No calls captured yet"
          subtitle="Calls made on this phone will appear here once the app has synced."
        />
      }
      ListFooterComponent={isFetchingNextPage ? <Loader /> : undefined}
    />
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg, gap: spacing.md },
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    ...shadow.card,
  },
  icon: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center" },
  phone: { ...font.h3, color: colors.text },
  meta: { ...font.small, color: colors.textMuted, marginTop: 2 },
  convert: {
    overflow: "hidden", // clip the press ripple to the rounded shape
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: colors.brand,
    borderRadius: radius.pill,
    paddingVertical: 8,
    paddingHorizontal: spacing.md,
  },
  convertText: { color: colors.onBrand, fontWeight: "700", fontSize: 13 },
});
