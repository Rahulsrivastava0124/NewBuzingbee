import React from "react";
import { View, Text, FlatList, Pressable, Alert, StyleSheet, ActivityIndicator } from "react-native";
import { useInfiniteQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { RootStackParamList } from "../App";
import { listCalls, convertCallToLead } from "../api/mobile";
import type { CallRow } from "../types";

type Props = NativeStackScreenProps<RootStackParamList, "RecentCalls">;

const fmtDuration = (s: number) => (s >= 60 ? `${Math.floor(s / 60)}m ${s % 60}s` : `${s}s`);

export default function RecentCallsScreen({ navigation }: Props) {
  const qc = useQueryClient();
  const { data, isLoading, fetchNextPage, hasNextPage, isFetchingNextPage, refetch } =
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

  const renderItem = ({ item }: { item: CallRow }) => (
    <View style={styles.row}>
      <View style={{ flex: 1 }}>
        <Text style={styles.phone}>
          {item.direction === "inbound" ? "↓ " : "↑ "}
          {item.phone || "unknown"}
        </Text>
        <Text style={styles.meta}>
          {new Date(item.startedAt).toLocaleString()} · {fmtDuration(item.durationSec)}
          {item.recording?.ready ? " · 🎧" : ""}
        </Text>
      </View>
      {item.lead ? (
        <Pressable style={styles.leadBadge} onPress={() => navigation.navigate("LeadDetail", { id: item.lead!.id })}>
          <Text style={styles.leadBadgeText}>{item.lead.leadId}</Text>
        </Pressable>
      ) : (
        <Pressable
          style={styles.convert}
          disabled={convert.isPending}
          onPress={() => convert.mutate(item)}
        >
          <Text style={styles.convertText}>Convert to lead</Text>
        </Pressable>
      )}
    </View>
  );

  if (isLoading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator />
      </View>
    );
  }

  return (
    <FlatList
      data={calls}
      keyExtractor={(c) => c.id}
      renderItem={renderItem}
      onEndReached={() => hasNextPage && fetchNextPage()}
      onEndReachedThreshold={0.4}
      onRefresh={refetch}
      refreshing={false}
      ListEmptyComponent={<Text style={styles.empty}>No calls captured yet.</Text>}
      ListFooterComponent={isFetchingNextPage ? <ActivityIndicator style={{ margin: 16 }} /> : null}
    />
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  row: { flexDirection: "row", alignItems: "center", padding: 16, borderBottomWidth: 1, borderBottomColor: "#eee" },
  phone: { fontSize: 16, fontWeight: "600" },
  meta: { color: "#666", marginTop: 2 },
  leadBadge: { backgroundColor: "#eef4ff", borderRadius: 8, paddingVertical: 6, paddingHorizontal: 12 },
  leadBadgeText: { color: "#4a90d9", fontWeight: "700" },
  convert: { backgroundColor: "#e08a2a", borderRadius: 8, paddingVertical: 8, paddingHorizontal: 12 },
  convertText: { color: "#fff", fontWeight: "700" },
  empty: { textAlign: "center", color: "#888", marginTop: 48 },
});
