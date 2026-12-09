import React, { useLayoutEffect, useState, useEffect } from "react";
import { View, Text, TextInput, FlatList, Pressable } from "react-native";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import type { TabProps } from "../navigation";
import { listLeads, getProfile } from "../api/mobile";
import { useCallFlow } from "../useCallFlow";
import type { Lead } from "../types";
import { EmptyState, Loader, Icon } from "../components/ui";
import LeadRow from "../components/LeadRow";
import { colors } from "../theme";

type Props = TabProps<"Leads">;

export default function LeadListScreen({ navigation }: Props) {
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState(""); // debounced
  const { call, sheet } = useCallFlow();
  // Managers can switch between their own leads and everyone's; team members
  // only ever have their own (the server enforces that too).
  const { data: me } = useQuery({ queryKey: ["me"], queryFn: getProfile, staleTime: Infinity });
  const isManager = me?.admin.role === "super" || me?.admin.role === "admin";
  const [scope, setScope] = useState<"mine" | "all">("mine");
  const showAll = isManager && scope === "all";

  useEffect(() => {
    navigation.setOptions({ title: showAll ? "All leads" : "My leads" });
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

  // Header button opens Profile (sign out lives there).
  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <Pressable hitSlop={8} accessibilityLabel="Open profile" onPress={() => navigation.navigate("Profile")}>
          <Icon name="user" size={20} color={colors.textMuted} />
        </Pressable>
      ),
    });
  }, [navigation]);

  const renderItem = ({ item, index }: { item: Lead; index: number }) => (
    <LeadRow
      lead={item}
      first={index === 0}
      last={index === leads.length - 1}
      onPress={() => navigation.navigate("LeadDetail", { id: item._id })}
      onCall={() => call({ id: item._id, label: item.businessName, phone: item.phone })}
    />
  );

  if (isLoading) return <Loader />;

  return (
    <View className="flex-1 bg-bg">
      <View className="mx-5 mt-3 flex-row items-center gap-2 rounded-xl bg-card px-3">
        <Icon name="search" size={18} color={colors.textFaint} />
        <TextInput
          className="flex-1 py-3 text-[15px] text-ink"
          placeholder="Search name, phone, lead ID…"
          placeholderTextColor={colors.textFaint}
          value={search}
          onChangeText={setSearch}
          autoCapitalize="none"
          clearButtonMode="while-editing"
        />
      </View>

      {isManager && (
        <View className="mx-5 mt-3 flex-row rounded-xl bg-hair p-1">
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
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 16, paddingBottom: 32 }}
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
