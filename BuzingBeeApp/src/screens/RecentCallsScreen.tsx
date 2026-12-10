import React, { useCallback, useState } from "react";
import { View, Text, SectionList, Pressable, Alert } from "react-native";
import { useInfiniteQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useFocusEffect } from "@react-navigation/native";
import type { TabProps } from "../navigation";
import { listCalls, convertCallToLead } from "../api/mobile";
import type { CallRow } from "../types";
import { EmptyState, Loader, Icon } from "../components/ui";
import { colors } from "../theme";
import { callSummary } from "../callResult";
import { BBCapture } from "../capture/BBCapture";

type Props = TabProps<"Calls">;

const fmtTime = (iso: string) => new Date(iso).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });

// "Today", "Yesterday", or "Mon, 6 Dec".
const dayTitle = (iso: string) => {
  const d = new Date(iso);
  const days = Math.round(
    (new Date().setHours(0, 0, 0, 0) - new Date(d).setHours(0, 0, 0, 0)) / 86400000,
  );
  if (days === 0) return "Today";
  if (days === 1) return "Yesterday";
  return d.toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" });
};

export default function RecentCallsScreen({ navigation }: Props) {
  const qc = useQueryClient();
  const { data, isLoading, fetchNextPage, hasNextPage, isFetchingNextPage } =
    useInfiniteQuery({
      queryKey: ["calls"],
      initialPageParam: undefined as string | undefined,
      queryFn: ({ pageParam }) => listCalls({ cursor: pageParam, limit: 30 }),
      getNextPageParam: (last) => last.nextCursor ?? undefined,
    });

  const calls: CallRow[] = data?.pages.flatMap((p) => p.calls) ?? [];

  // Send this phone's new calls first, then reload the list. Otherwise a call
  // only shows up after the background sync, up to 15 minutes later.
  const [syncing, setSyncing] = useState(false);
  const syncAndReload = useCallback(async () => {
    setSyncing(true);
    try {
      await BBCapture.syncNow();
    } catch {
      // Offline or not set up: still show what the server has.
    }
    await qc.invalidateQueries({ queryKey: ["calls"] });
    setSyncing(false);
  }, [qc]);
  useFocusEffect(
    useCallback(() => {
      syncAndReload();
    }, [syncAndReload]),
  );

  // Newest first from the API, so consecutive calls share a day.
  const sections: { title: string; data: CallRow[] }[] = [];
  for (const c of calls) {
    const title = dayTitle(c.startedAt);
    if (sections.at(-1)?.title === title) sections.at(-1)!.data.push(c);
    else sections.push({ title, data: [c] });
  }

  const convert = useMutation({
    mutationFn: (call: CallRow) => convertCallToLead({ phone: call.phone, callRecordId: call.id }),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ["calls"] });
      qc.invalidateQueries({ queryKey: ["leads"] });
      navigation.navigate("LeadDetail", { id: res.lead._id });
    },
    onError: (e: any) => Alert.alert("Lead not added", e?.message || "Check your connection and try again."),
  });

  if (isLoading) return <Loader />;

  return (
    <SectionList
      style={{ flex: 1, backgroundColor: colors.bg }}
      sections={sections}
      keyExtractor={(c) => c.id}
      stickySectionHeadersEnabled={false}
      contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 32 }}
      renderSectionHeader={({ section }) => (
        <Text className="mb-2 mt-6 text-[15px] font-bold text-ink">
          {section.title} <Text className="font-normal text-muted">{section.data.length}</Text>
        </Text>
      )}
      renderItem={({ item, index, section }) => (
        <CallItem
          call={item}
          first={index === 0}
          last={index === section.data.length - 1}
          adding={convert.isPending}
          onOpen={() => item.lead && navigation.navigate("LeadDetail", { id: item.lead.id })}
          onAdd={() => convert.mutate(item)}
        />
      )}
      onEndReached={() => hasNextPage && fetchNextPage()}
      onEndReachedThreshold={0.4}
      onRefresh={syncAndReload}
      refreshing={syncing}
      ListEmptyComponent={
        <EmptyState
          icon="phone"
          title="No calls yet"
          subtitle="Calls made or received on this phone in the last 30 days show up here. Pull down to check again."
        />
      }
      ListFooterComponent={isFetchingNextPage ? <Loader /> : undefined}
    />
  );
}

// One call: time, who (lead name or number), what happened, and either a way
// into the lead or a button to make the number a lead.
function CallItem({
  call,
  first,
  last,
  adding,
  onOpen,
  onAdd,
}: {
  call: CallRow;
  first: boolean;
  last: boolean;
  adding: boolean;
  onOpen: () => void;
  onAdd: () => void;
}) {
  const sum = callSummary(call);

  return (
    <Pressable
      onPress={onOpen}
      disabled={!call.lead}
      className={`flex-row items-center bg-card px-4 py-3.5 active:bg-bg ${first ? "rounded-t-2xl" : ""} ${
        last ? "rounded-b-2xl" : "border-b border-hair"
      }`}
    >
      <Text className="w-[72px] text-[13px] font-semibold text-ink" style={{ fontVariant: ["tabular-nums"] }}>
        {fmtTime(call.startedAt)}
      </Text>
      <View className="flex-1 pr-3">
        <Text className="text-[16px] font-semibold text-ink" numberOfLines={1}>
          {call.lead?.businessName || call.phone || "Unknown number"}
        </Text>
        <View className="mt-0.5 flex-row items-center gap-1.5">
          <Text className="shrink text-[13px] text-muted" numberOfLines={1}>
            <Text className="font-semibold" style={{ color: sum.color }}>
              {sum.label}
            </Text>
            , {sum.detail}
          </Text>
          {call.recording?.ready && <Icon name="headphones" size={13} color={colors.textMuted} />}
        </View>
      </View>
      {call.lead ? (
        <Icon name="chevron-right" size={18} color={colors.textFaint} />
      ) : (
        <Pressable
          onPress={onAdd}
          disabled={adding}
          hitSlop={6}
          className={`rounded-full bg-brand-tint px-3 py-1.5 active:opacity-70 ${adding ? "opacity-50" : ""}`}
        >
          <Text className="text-[13px] font-bold text-brand-dark">Add lead</Text>
        </Pressable>
      )}
    </Pressable>
  );
}
