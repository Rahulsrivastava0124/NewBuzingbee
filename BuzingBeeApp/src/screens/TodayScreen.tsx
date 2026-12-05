import React from "react";
import { View, Text, FlatList } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useQuery } from "@tanstack/react-query";
import type { TabProps } from "../navigation";
import { listLeads } from "../api/mobile";
import { useCallFlow } from "../useCallFlow";
import type { Lead } from "../types";
import { Icon, EmptyState, Loader } from "../components/ui";
import LeadRow from "../components/LeadRow";
import { colors } from "../theme";

const DAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

const greeting = () => {
  const h = new Date().getHours();
  if (h < 12) return "good morning.";
  if (h < 17) return "good afternoon.";
  return "good evening.";
};

// Sunday-first week around today.
const weekDates = () => {
  const today = new Date();
  const start = new Date(today);
  start.setDate(today.getDate() - today.getDay());
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    return d;
  });
};

export default function TodayScreen({ navigation }: TabProps<"Today">) {
  const { call, sheet } = useCallFlow();
  const { data, isLoading, refetch, isRefetching } = useQuery({
    queryKey: ["leads", "due", "count"],
    queryFn: () => listLeads({ mine: 1, followUp: "due", limit: 50 }),
  });
  const leads: Lead[] = data?.leads ?? [];
  const week = weekDates();
  const todayDate = new Date().getDate();

  const header = (
    <View>
      {/* Top bar */}
      <View className="flex-row items-center justify-between pt-2">
        <View className="flex-row items-center gap-1.5 rounded-full border border-hair bg-card px-3 py-1.5">
          <Icon name="zap" size={14} color={colors.brand} />
          <Text className="text-[13px] font-bold text-ink">{leads.length}</Text>
        </View>
        <Text className="text-[22px] font-extrabold tracking-tight text-ink">{greeting()}</Text>
        <View className="h-10 w-10 items-center justify-center rounded-full bg-ink">
          <Icon name="user" size={20} color="#fff" />
        </View>
      </View>

      {/* Square date strip */}
      <View className="mt-5 flex-row gap-1.5">
        {week.map((d, i) => {
          const isToday = d.getDate() === todayDate;
          return (
            <View
              key={i}
              className={`aspect-square flex-1 items-center justify-center rounded-xl ${
                isToday ? "bg-ink" : "border border-hair bg-card"
              }`}
            >
              <Text className={`text-[11px] ${isToday ? "text-white/70" : "text-faint"}`}>{DAYS[i]}</Text>
              <Text className={`mt-0.5 text-[15px] font-bold ${isToday ? "text-white" : "text-muted"}`}>
                {d.getDate()}
              </Text>
            </View>
          );
        })}
      </View>

      <Text className="mb-3 mt-6 text-[17px] font-extrabold text-ink">Today's follow-ups</Text>
    </View>
  );

  if (isLoading) return <Loader />;

  return (
    <SafeAreaView edges={["top"]} className="flex-1 bg-bg">
      <FlatList
        data={leads}
        keyExtractor={(l) => l._id}
        renderItem={({ item }) => (
          <LeadRow
            lead={item}
            onPress={() => navigation.navigate("LeadDetail", { id: item._id })}
            onCall={() => call({ id: item._id, label: item.businessName, phone: item.phone })}
          />
        )}
        ListHeaderComponent={header}
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 32, gap: 8 }}
        onRefresh={refetch}
        refreshing={isRefetching}
        ListEmptyComponent={
          <EmptyState
            icon="check-circle"
            title="All caught up"
            subtitle="No follow-ups are due today. Add a lead or check back later."
          />
        }
      />
      {sheet}
    </SafeAreaView>
  );
}
