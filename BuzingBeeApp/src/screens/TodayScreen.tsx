import React, { useEffect, useState } from "react";
import { View, Text, FlatList, Pressable } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useQuery } from "@tanstack/react-query";
import type { TabProps } from "../navigation";
import { listLeads, listTasks, ackTask } from "../api/mobile";
import { useCallFlow } from "../useCallFlow";
import type { Lead, CallTask } from "../types";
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

const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const endOfDay = (d: Date) => new Date(addDays(startOfDay(d), 1).getTime() - 1);
const dayKey = (d: Date) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
const sameDay = (a: Date, b: Date) => dayKey(a) === dayKey(b);

// Sunday that starts the week containing d.
const weekStartOf = (d: Date) => addDays(startOfDay(d), -d.getDay());

export default function TodayScreen({ navigation }: TabProps<"Today">) {
  const { call, sheet } = useCallFlow();
  const today = startOfDay(new Date());
  const [selected, setSelected] = useState(today);
  const [weekStart, setWeekStart] = useState(weekStartOf(today));
  const week = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
  const isToday = sameDay(selected, today);

  // Today: everything due by tonight, overdue included (same list as before).
  const due = useQuery({
    queryKey: ["leads", "due", "count"],
    queryFn: () => listLeads({ mine: 1, followUp: "due", limit: 50 }),
  });

  // The shown week's follow-ups: dots under busy days, and the list for any
  // other day picked on the calendar.
  // ponytail: one page of 100 per week; page through nextCursor if an agent ever has more.
  const weekQuery = useQuery({
    queryKey: ["leads", "week", weekStart.toISOString()],
    queryFn: () =>
      listLeads({
        mine: 1,
        from: weekStart.toISOString(),
        to: endOfDay(addDays(weekStart, 6)).toISOString(),
        limit: 100,
      }),
  });
  const weekLeads: Lead[] = weekQuery.data?.leads ?? [];
  const perDay = new Map<string, number>();
  for (const l of weekLeads) {
    if (!l.nextFollowUpAt) continue;
    const k = dayKey(new Date(l.nextFollowUpAt));
    perDay.set(k, (perDay.get(k) ?? 0) + 1);
  }

  const leads: Lead[] = isToday
    ? due.data?.leads ?? []
    : weekLeads.filter((l) => l.nextFollowUpAt && sameDay(new Date(l.nextFollowUpAt), selected));

  // Calls a manager asked me to make. Re-checked every minute as a push fallback.
  const { data: taskData, refetch: refetchTasks } = useQuery({
    queryKey: ["tasks"],
    queryFn: listTasks,
    refetchInterval: 60_000,
  });
  const tasks: CallTask[] = taskData?.tasks ?? [];

  // Tell the manager I've seen new tasks (fire-and-forget).
  useEffect(() => {
    tasks.filter((t) => t.status === "open").forEach((t) => ackTask(t.id, "seen").catch(() => {}));
  }, [tasks]);

  const callTask = (t: CallTask) =>
    t.lead && call({ id: t.lead.id, label: t.lead.businessName, phone: t.lead.phone });
  const markDone = (t: CallTask) => ackTask(t.id, "done").then(() => refetchTasks(), () => {});

  const shiftWeek = (n: number) => setWeekStart((w) => addDays(w, n * 7));
  const goToday = () => {
    setSelected(today);
    setWeekStart(weekStartOf(today));
  };
  const monthLabel = weekStart.toLocaleDateString(undefined, { month: "long", year: "numeric" });
  const dayLabel = selected.toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" });

  const header = (
    <View>
      {/* Top bar */}
      <View className="flex-row items-center justify-between pt-2">
        <View className="flex-row items-center gap-1.5 rounded-full border border-hair bg-card px-3 py-1.5">
          <Icon name="zap" size={14} color={colors.brand} />
          <Text className="text-[13px] font-bold text-ink">{due.data?.leads?.length ?? 0}</Text>
        </View>
        <Text className="text-[22px] font-extrabold tracking-tight text-ink">{greeting()}</Text>
        <Pressable
          onPress={() => navigation.navigate("Profile")}
          hitSlop={8}
          accessibilityLabel="Open profile"
          className="h-10 w-10 items-center justify-center rounded-full bg-ink active:opacity-80"
        >
          <Icon name="user" size={20} color="#fff" />
        </Pressable>
      </View>

      {/* Month + week navigation */}
      <View className="mt-5 flex-row items-center justify-between">
        <Pressable onPress={() => shiftWeek(-1)} hitSlop={10} accessibilityLabel="Previous week" className="p-1">
          <Icon name="chevron-left" size={20} color={colors.textMuted} />
        </Pressable>
        <Pressable onPress={goToday} hitSlop={6} className="flex-row items-center gap-2">
          <Text className="text-[15px] font-bold text-ink">{monthLabel}</Text>
          {!isToday && <Text className="text-[13px] font-semibold text-brand">Today</Text>}
        </Pressable>
        <Pressable onPress={() => shiftWeek(1)} hitSlop={10} accessibilityLabel="Next week" className="p-1">
          <Icon name="chevron-right" size={20} color={colors.textMuted} />
        </Pressable>
      </View>

      {/* Square date strip: tap a day to see its follow-ups; a dot marks busy days */}
      <View className="mt-3 flex-row gap-1.5">
        {week.map((d, i) => {
          const isSel = sameDay(d, selected);
          const isNow = sameDay(d, today);
          const busy = (perDay.get(dayKey(d)) ?? 0) > 0;
          return (
            <Pressable
              key={i}
              onPress={() => setSelected(d)}
              accessibilityLabel={`Follow-ups on ${d.toDateString()}`}
              className={`aspect-square flex-1 items-center justify-center rounded-xl ${
                isSel ? "bg-ink" : isNow ? "border-2 border-brand bg-card" : "border border-hair bg-card"
              }`}
            >
              <Text className={`text-[11px] ${isSel ? "text-white/70" : "text-faint"}`}>{DAYS[i]}</Text>
              <Text className={`mt-0.5 text-[15px] font-bold ${isSel ? "text-white" : "text-muted"}`}>
                {d.getDate()}
              </Text>
              <View className={`mt-0.5 h-1.5 w-1.5 rounded-full ${busy ? (isSel ? "bg-white" : "bg-brand") : ""}`} />
            </Pressable>
          );
        })}
      </View>

      {isToday && tasks.length > 0 && (
        <View className="mt-6">
          <Text className="mb-3 text-[17px] font-extrabold text-ink">Calls to make</Text>
          <View className="gap-2">
            {tasks.map((t) => (
              <TaskCard key={t.id} task={t} onCall={() => callTask(t)} onDone={() => markDone(t)} />
            ))}
          </View>
        </View>
      )}

      <Text className="mb-3 mt-6 text-[17px] font-extrabold text-ink">
        {isToday ? "Today's follow-ups" : `Follow-ups · ${dayLabel}`}
      </Text>
    </View>
  );

  if (due.isLoading) return <Loader />;

  const listLoading = !isToday && weekQuery.isLoading;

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
        onRefresh={() => {
          due.refetch();
          weekQuery.refetch();
          refetchTasks();
        }}
        refreshing={due.isRefetching || weekQuery.isRefetching}
        ListEmptyComponent={
          listLoading ? (
            <Loader />
          ) : (
            <EmptyState
              icon="check-circle"
              title={isToday ? "All caught up" : "Nothing planned"}
              subtitle={
                isToday
                  ? "No follow-ups are due today. Add a lead or check back later."
                  : `No follow-ups on ${dayLabel}.`
              }
            />
          )
        }
      />
      {sheet}
    </SafeAreaView>
  );
}

// A manager's "call this lead" request: dark card so it stands out from follow-ups.
function TaskCard({ task, onCall, onDone }: { task: CallTask; onCall: () => void; onDone: () => void }) {
  return (
    <View className="flex-row items-center gap-3 rounded-2xl bg-ink p-4">
      <View className="flex-1">
        <Text className="text-[16px] font-bold text-white" numberOfLines={1}>
          {task.lead?.businessName || "Lead removed"}
        </Text>
        {!!task.note && (
          <Text className="mt-1 text-[14px] text-white/80" numberOfLines={2}>
            {task.note}
          </Text>
        )}
        <Text className="mt-1.5 text-[12px] text-white/50">
          From {task.createdBy?.username || "your manager"}
          {task.lead?.phone ? ` · ${task.lead.phone}` : ""}
        </Text>
        <Pressable onPress={onDone} hitSlop={8} className="mt-2 self-start">
          <Text className="text-[13px] font-semibold text-white/70">Mark done</Text>
        </Pressable>
      </View>
      {!!task.lead?.phone && (
        <Pressable
          onPress={onCall}
          hitSlop={10}
          className="h-12 w-12 items-center justify-center rounded-full bg-brand active:opacity-80"
        >
          <Icon name="phone" size={20} color="#fff" />
        </Pressable>
      )}
    </View>
  );
}
