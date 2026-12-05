import React, { useLayoutEffect, useState, useEffect } from "react";
import { View, Text, TextInput, FlatList, Pressable, Alert, StyleSheet } from "react-native";
import { useInfiniteQuery, useQuery, useQueryClient } from "@tanstack/react-query";
import type { TabProps } from "../navigation";
import { listLeads, getProfile } from "../api/mobile";
import { logout } from "../api/auth";
import { stopCapture } from "../device";
import { useCallFlow } from "../useCallFlow";
import type { Lead } from "../types";
import { EmptyState, Loader, Icon } from "../components/ui";
import LeadRow from "../components/LeadRow";
import { colors, spacing, radius } from "../theme";

type Props = TabProps<"Leads">;

export default function LeadListScreen({ navigation }: Props) {
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState(""); // debounced
  const { call, sheet } = useCallFlow();
  const qc = useQueryClient();
  // Managers can switch between their own leads and everyone's; team members
  // only ever have their own (the server enforces that too).
  const { data: me } = useQuery({ queryKey: ["me"], queryFn: getProfile, staleTime: Infinity });
  const isManager = me?.admin.role === "super" || me?.admin.role === "admin";
  const [scope, setScope] = useState<"mine" | "all">("mine");
  const showAll = isManager && scope === "all";

  useEffect(() => {
    navigation.setOptions({ title: showAll ? "All Leads" : "My Leads" });
  }, [navigation, showAll]);

  useEffect(() => {
    const t = setTimeout(() => setQuery(search.trim()), 350);
    return () => clearTimeout(t);
  }, [search]);

  const { data, isLoading, fetchNextPage, hasNextPage, isFetchingNextPage, refetch, isRefetching } =
    useInfiniteQuery({
      queryKey: ["leads", showAll ? "all" : "mine", query],
      initialPageParam: undefined as string | undefined,
      queryFn: ({ pageParam }) =>
        // Mine = leads assigned to me; All = every lead (managers only).
        // Search narrows either; Today shows the due ones.
        listLeads({ mine: showAll ? undefined : 1, q: query, cursor: pageParam, limit: 30 }),
      getNextPageParam: (last) => last.nextCursor ?? undefined,
    });

  const leads: Lead[] = data?.pages.flatMap((p) => p.leads) ?? [];

  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <Pressable
          hitSlop={8}
          onPress={() =>
            Alert.alert("Sign out?", "You'll need a new WhatsApp code to sign back in.", [
              { text: "Cancel", style: "cancel" },
              {
                text: "Sign out",
                style: "destructive",
                onPress: async () => {
                  await stopCapture();
                  await logout();
                  qc.clear(); // drop the previous user's cached leads/profile
                  // Reset the root stack (sign-out leaves the tabs entirely).
                  navigation.getParent()?.reset({ index: 0, routes: [{ name: "Login" }] });
                },
              },
            ])
          }
        >
          <Icon name="log-out" size={20} color={colors.textMuted} />
        </Pressable>
      ),
    });
  }, [navigation, qc]);

  const renderItem = ({ item }: { item: Lead }) => (
    <LeadRow
      lead={item}
      onPress={() => navigation.navigate("LeadDetail", { id: item._id })}
      onCall={() => call({ id: item._id, label: item.businessName, phone: item.phone })}
    />
  );

  if (isLoading) return <Loader />;

  return (
    <View style={styles.screen}>
      <View style={styles.searchWrap}>
        <Icon name="search" size={18} color={colors.textFaint} />
        <TextInput
          style={styles.search}
          placeholder="Search name, phone, lead ID…"
          placeholderTextColor={colors.textFaint}
          value={search}
          onChangeText={setSearch}
          autoCapitalize="none"
          clearButtonMode="while-editing"
        />
      </View>

      {isManager && (
        <View className="mx-4 mt-3 flex-row rounded-xl bg-hair p-1">
          {(["mine", "all"] as const).map((s) => (
            <Pressable
              key={s}
              onPress={() => setScope(s)}
              className={`flex-1 items-center rounded-lg py-2 ${scope === s ? "bg-card" : ""}`}
              style={scope === s ? { elevation: 1 } : undefined}
            >
              <Text className={`text-[14px] ${scope === s ? "font-bold text-ink" : "font-semibold text-muted"}`}>
                {s === "mine" ? "My leads" : "All leads"}
              </Text>
            </Pressable>
          ))}
        </View>
      )}

      <FlatList
        data={leads}
        keyExtractor={(l) => l._id}
        renderItem={renderItem}
        contentContainerStyle={styles.listContent}
        onEndReached={() => hasNextPage && fetchNextPage()}
        onEndReachedThreshold={0.4}
        onRefresh={refetch}
        refreshing={isRefetching}
        keyboardShouldPersistTaps="handled"
        ListEmptyComponent={
          query ? (
            <EmptyState icon="search" title="No matches" subtitle={`Nothing found for "${query}".`} />
          ) : (
            <EmptyState
              icon="user"
              title={showAll ? "No leads yet" : "No leads assigned to you"}
              subtitle={showAll ? "Leads added in the CRM will show up here." : "Leads assigned to you in the CRM will show up here."}
            />
          )
        }
        ListFooterComponent={isFetchingNextPage ? <Loader /> : undefined}
      />
      {sheet}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  searchWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    backgroundColor: colors.surface,
    marginHorizontal: spacing.lg,
    marginTop: spacing.md,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  search: { flex: 1, paddingVertical: 12, fontSize: 15, color: colors.text },
  listContent: { padding: spacing.lg, paddingBottom: spacing.xxl, gap: spacing.sm },
});
