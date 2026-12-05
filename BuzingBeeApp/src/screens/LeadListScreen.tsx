import React, { useLayoutEffect, useState, useEffect } from "react";
import { View, Text, TextInput, FlatList, Pressable, Linking, Alert, StyleSheet, ActivityIndicator } from "react-native";
import { useInfiniteQuery } from "@tanstack/react-query";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { RootStackParamList } from "../App";
import { listLeads } from "../api/mobile";
import { logout } from "../api/auth";
import { stopCapture } from "../device";
import type { Lead } from "../types";

type Props = NativeStackScreenProps<RootStackParamList, "Leads">;

const TEMP_COLOR: Record<string, string> = {
  hot: "#e5484d",
  warm: "#e08a2a",
  cold: "#4a90d9",
  "not-qualified": "#999",
};

export default function LeadListScreen({ navigation }: Props) {
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState(""); // debounced

  useEffect(() => {
    const t = setTimeout(() => setQuery(search.trim()), 350);
    return () => clearTimeout(t);
  }, [search]);

  const { data, isLoading, fetchNextPage, hasNextPage, isFetchingNextPage, refetch } =
    useInfiniteQuery({
      queryKey: ["leads", query || "due"],
      initialPageParam: undefined as string | undefined,
      queryFn: ({ pageParam }) =>
        query
          ? listLeads({ q: query, cursor: pageParam, limit: 30 })
          : listLeads({ followUp: "due", cursor: pageParam, limit: 30 }),
      getNextPageParam: (last) => last.nextCursor ?? undefined,
    });

  const leads: Lead[] = data?.pages.flatMap((p) => p.leads) ?? [];

  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <Pressable
          hitSlop={8}
          onPress={() =>
            Alert.alert("Sign out?", undefined, [
              { text: "Cancel", style: "cancel" },
              {
                text: "Sign out",
                style: "destructive",
                onPress: async () => {
                  await stopCapture();
                  await logout();
                  navigation.reset({ index: 0, routes: [{ name: "Login" }] });
                },
              },
            ])
          }
        >
          <Text style={{ color: "#e08a2a", fontWeight: "600" }}>Sign out</Text>
        </Pressable>
      ),
    });
  }, [navigation]);

  const dial = (phone: string) => phone && Linking.openURL(`tel:${phone.replace(/\s/g, "")}`);

  const renderItem = ({ item }: { item: Lead }) => (
    <Pressable style={styles.row} onPress={() => navigation.navigate("LeadDetail", { id: item._id })}>
      <View style={{ flex: 1 }}>
        <Text style={styles.name}>{item.businessName}</Text>
        <Text style={styles.meta}>
          {item.contactPerson || "—"} · {item.phone || "no phone"}
        </Text>
        <View style={styles.tags}>
          <Text style={[styles.tag, { color: TEMP_COLOR[item.temperature] || "#999" }]}>
            {item.temperature}
          </Text>
          <Text style={styles.stage}>{item.stage}</Text>
        </View>
      </View>
      <Pressable style={styles.call} onPress={() => dial(item.phone)} hitSlop={8}>
        <Text style={styles.callText}>Call</Text>
      </Pressable>
    </Pressable>
  );

  if (isLoading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator />
      </View>
    );
  }

  return (
    <View style={{ flex: 1 }}>
      <TextInput
        style={styles.search}
        placeholder="Search name, phone, lead ID…"
        value={search}
        onChangeText={setSearch}
        autoCapitalize="none"
        clearButtonMode="while-editing"
      />
      <View style={styles.links}>
        <Pressable onPress={() => navigation.navigate("NewLead")}>
          <Text style={styles.callsLinkText}>+ New lead</Text>
        </Pressable>
        <Pressable onPress={() => navigation.navigate("SyncStatus")}>
          <Text style={styles.callsLinkText}>Sync status</Text>
        </Pressable>
        <Pressable onPress={() => navigation.navigate("RecentCalls")}>
          <Text style={styles.callsLinkText}>Recent calls ›</Text>
        </Pressable>
      </View>
      <FlatList
        data={leads}
        keyExtractor={(l) => l._id}
        renderItem={renderItem}
        onEndReached={() => hasNextPage && fetchNextPage()}
        onEndReachedThreshold={0.4}
        onRefresh={refetch}
        refreshing={false}
        keyboardShouldPersistTaps="handled"
        ListEmptyComponent={<Text style={styles.empty}>{query ? "No matches." : "No follow-ups due. 🎉"}</Text>}
        ListFooterComponent={isFetchingNextPage ? <ActivityIndicator style={{ margin: 16 }} /> : null}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  row: { flexDirection: "row", alignItems: "center", padding: 16, borderBottomWidth: 1, borderBottomColor: "#eee" },
  name: { fontSize: 16, fontWeight: "700" },
  meta: { color: "#666", marginTop: 2 },
  tags: { flexDirection: "row", gap: 10, marginTop: 6 },
  tag: { fontWeight: "700", fontSize: 12, textTransform: "uppercase" },
  stage: { fontSize: 12, color: "#888" },
  call: { backgroundColor: "#e08a2a", borderRadius: 8, paddingVertical: 8, paddingHorizontal: 16 },
  callText: { color: "#fff", fontWeight: "700" },
  search: { margin: 12, marginBottom: 0, borderWidth: 1, borderColor: "#ddd", borderRadius: 10, paddingHorizontal: 14, paddingVertical: 10, fontSize: 15 },
  links: { flexDirection: "row", justifyContent: "space-between", padding: 12 },
  callsLinkText: { color: "#e08a2a", fontWeight: "600" },
  empty: { textAlign: "center", color: "#888", marginTop: 48 },
});
