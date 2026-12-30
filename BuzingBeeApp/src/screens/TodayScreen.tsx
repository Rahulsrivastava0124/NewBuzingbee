import React, { useEffect, useRef, useState } from "react";
import { View, Text, SectionList, Pressable, Animated, PanResponder, useWindowDimensions } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { TabProps } from "../navigation";
import { listLeads, listTasks, ackTask, getProfile } from "../api/mobile";
import { useCallFlow } from "../useCallFlow";
import type { Lead, CallTask } from "../types";
import { Icon, EmptyState, Loader, Avatar } from "../components/ui";
import UpdateBanner from "../components/UpdateBanner";
import TodayStats from "../components/TodayStats";
import { TEMP_LABEL } from "../components/LeadRow";
import { colors, tempTone } from "../theme";

const DAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const endOfDay = (d: Date) => new Date(addDays(startOfDay(d), 1).getTime() - 1);
const dayKey = (d: Date) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
const sameDay = (a: Date, b: Date) => dayKey(a) === dayKey(b);

// Sunday that starts the week containing d.
const weekStartOf = (d: Date) => addDays(startOfDay(d), -d.getDay());

export default function TodayScreen({ navigation }: TabProps<"Today">) {
  const { call } = useCallFlow();
  const qc = useQueryClient();
  const { data: me } = useQuery({ queryKey: ["me"], queryFn: getProfile, staleTime: Infinity });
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

  // Next/previous week, keeping the same weekday selected so the heading matches the strip.
  const shiftWeek = (n: number) => {
    setWeekStart((w) => addDays(w, n * 7));
    setSelected((d) => addDays(d, n * 7));
  };

  // Swipe the week strip: left = next week, right = previous. The strip follows
  // the finger, slides out, and the new week slides in from the other side.
  const { width } = useWindowDimensions();
  const slide = useRef(new Animated.Value(0)).current;
  const swipe = useRef(
    PanResponder.create({
      // Only a mostly-sideways drag: taps still pick a day, vertical drags scroll the list.
      onMoveShouldSetPanResponder: (_e, g) => Math.abs(g.dx) > 12 && Math.abs(g.dx) > Math.abs(g.dy) * 1.5,
      onPanResponderMove: (_e, g) => slide.setValue(g.dx),
      onPanResponderRelease: (_e, g) => {
        const dir = g.dx < -60 || g.vx < -0.5 ? 1 : g.dx > 60 || g.vx > 0.5 ? -1 : 0;
        if (!dir) {
          Animated.spring(slide, { toValue: 0, useNativeDriver: true }).start();
          return;
        }
        Animated.timing(slide, { toValue: -dir * width, duration: 140, useNativeDriver: true }).start(() => {
          shiftWeek(dir);
          slide.setValue(dir * width);
          Animated.timing(slide, { toValue: 0, duration: 160, useNativeDriver: true }).start();
        });
      },
      onPanResponderTerminate: () => Animated.spring(slide, { toValue: 0, useNativeDriver: true }).start(),
    }),
  ).current;
  const goToday = () => {
    setSelected(today);
    setWeekStart(weekStartOf(today));
  };

  // Overdue first, then the day's calls in time order.
  const byTime = (a: Lead, b: Lead) => (a.nextFollowUpAt ?? "").localeCompare(b.nextFollowUpAt ?? "");
  const late = leads.filter((l) => l.nextFollowUpAt && new Date(l.nextFollowUpAt) < today).sort(byTime);
  const onDay = leads.filter((l) => !late.includes(l)).sort(byTime);
  const sections = [
    ...(late.length ? [{ title: "Overdue", data: late }] : []),
    ...(onDay.length ? [{ title: isToday ? "Today" : "", data: onDay }] : []),
  ];

  const monthLabel = weekStart.toLocaleDateString(undefined, { month: "long", year: "numeric" });
  const weekday = selected.toLocaleDateString(undefined, { weekday: "long" });
  const dayLabel = selected.toLocaleDateString(undefined, { day: "numeric", month: "long" });
  const summary = isToday
    ? leads.length
      ? `${plural(leads.length, "follow-up")} to make${late.length ? `, ${late.length} overdue` : ""}`
      : "Nothing due today"
    : leads.length
      ? `${plural(leads.length, "follow-up")} planned`
      : "Nothing planned";

  const header = (
    <View className="pb-2">
      {/* Month, profile */}
      <View className="flex-row items-center pt-3">
        <Text className="flex-1 text-[15px] font-semibold text-muted">{monthLabel}</Text>
        <Pressable
          onPress={() => navigation.navigate("Profile")}
          hitSlop={8}
          accessibilityLabel="Open profile"
          className="ml-2 active:opacity-80"
        >
          <Avatar name={me?.admin.username || "?"} size={36} />
        </Pressable>
      </View>

      <UpdateBanner />

      {/* The day you're looking at: the one big thing on the screen */}
      <Text className="mt-5 text-[34px] font-extrabold leading-[40px] tracking-tight text-ink">
        {weekday} {selected.getDate()}
      </Text>
      <View className="mt-1 flex-row items-center gap-3">
        <Text className="text-[15px] text-muted">{summary}</Text>
        {!isToday && (
          <Pressable onPress={goToday} hitSlop={8}>
            <Text className="text-[15px] font-semibold text-brand-dark">Back to today</Text>
          </Pressable>
        )}
      </View>

      {/* Week strip: tap a day, swipe for another week; a dot marks days with follow-ups */}
      <Animated.View
        {...swipe.panHandlers}
        accessibilityHint="Swipe left or right for another week"
        style={{ transform: [{ translateX: slide }] }}
      >
        <View className="mt-5 flex-row gap-1.5">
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
                  isSel ? "bg-ink" : isNow ? "bg-brand-tint" : "active:bg-hair"
                }`}
              >
                <Text className={`text-[11px] ${isSel ? "text-white/60" : "text-faint"}`}>{DAYS[i]}</Text>
                <Text
                  className={`mt-0.5 text-[16px] font-bold ${
                    isSel ? "text-white" : isNow ? "text-brand-dark" : "text-ink"
                  }`}
                >
                  {d.getDate()}
                </Text>
                <View className={`mt-0.5 h-1 w-1 rounded-full ${busy ? (isSel ? "bg-white" : "bg-brand") : ""}`} />
              </Pressable>
            );
          })}
        </View>
      </Animated.View>

      {/* Today's numbers: call minutes gauge, calling, follow-ups, incentive */}
      <TodayStats />

      {isToday && tasks.length > 0 && (
        <View className="mt-7">
          <Text className="mb-2 text-[15px] font-bold text-ink">From your manager</Text>
          <View className="gap-2">
            {tasks.map((t) => (
              <TaskCard key={t.id} task={t} onCall={() => callTask(t)} onDone={() => markDone(t)} />
            ))}
          </View>
        </View>
      )}
    </View>
  );

  if (due.isLoading) return <Loader />;

  const listLoading = !isToday && weekQuery.isLoading;

  return (
    <SafeAreaView edges={["top"]} className="flex-1 bg-bg">
      <SectionList
        sections={sections}
        keyExtractor={(l) => l._id}
        stickySectionHeadersEnabled={false}
        renderSectionHeader={({ section }) =>
          section.title ? (
            <Text className="mb-2 mt-6 text-[15px] font-bold text-ink">
              {section.title} <Text className="font-normal text-muted">{section.data.length}</Text>
            </Text>
          ) : (
            <View className="h-6" />
          )
        }
        renderItem={({ item, index, section }) => (
          <FollowUpRow
            lead={item}
            today={today}
            first={index === 0}
            last={index === section.data.length - 1}
            onPress={() => navigation.navigate("LeadDetail", { id: item._id })}
            onCall={() => call({ id: item._id, label: item.businessName, phone: item.phone })}
          />
        )}
        ListHeaderComponent={header}
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 32 }}
        onRefresh={() => {
          due.refetch();
          weekQuery.refetch();
          qc.invalidateQueries({ queryKey: ["my-stats"] });
          refetchTasks();
        }}
        refreshing={due.isRefetching || weekQuery.isRefetching}
        ListEmptyComponent={
          listLoading ? (
            <Loader />
          ) : (
            <EmptyState
              icon="check-circle"
              title={isToday ? "No calls left today" : `Nothing on ${dayLabel}`}
              subtitle={
                isToday
                  ? "Pick a day above to plan ahead, or add a lead with +."
                  : "Set a follow-up date on a lead and it shows up here."
              }
            />
          )
        }
      />
    </SafeAreaView>
  );
}

// One follow-up on the day's call sheet: when, who, and a call button.
// Rows share one white panel per section (rounded only at its ends).
function FollowUpRow({
  lead,
  today,
  first,
  last,
  onPress,
  onCall,
}: {
  lead: Lead;
  today: Date;
  first: boolean;
  last: boolean;
  onPress: () => void;
  onCall: () => void;
}) {
  const at = lead.nextFollowUpAt ? new Date(lead.nextFollowUpAt) : null;
  const daysLate = at ? Math.round((today.getTime() - startOfDay(at).getTime()) / 86400000) : 0;
  const when = !at
    ? "—"
    : daysLate > 0
      ? `${daysLate}d late`
      : at.getHours() === 0 && at.getMinutes() === 0
        ? "Any time"
        : at.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  const tone = tempTone[lead.temperature] ?? tempTone["not-qualified"];

  return (
    <Pressable
      onPress={onPress}
      className={`flex-row items-center bg-card px-4 py-3.5 active:bg-bg ${first ? "rounded-t-2xl" : ""} ${
        last ? "rounded-b-2xl" : "border-b border-hair"
      }`}
    >
      <Text
        className="w-[72px] text-[13px] font-semibold"
        style={{ color: daysLate > 0 ? colors.danger : colors.text, fontVariant: ["tabular-nums"] }}
      >
        {when}
      </Text>
      <View className="flex-1 pr-3">
        <Text className="text-[16px] font-semibold text-ink" numberOfLines={1}>
          {lead.businessName}
        </Text>
        <Text className="mt-0.5 text-[13px] text-muted" numberOfLines={1}>
          <Text className="font-semibold" style={{ color: tone.fg }}>
            {TEMP_LABEL[lead.temperature] ?? "Not qualified"}
          </Text>
          {lead.contactPerson && lead.contactPerson !== lead.businessName ? `, ${lead.contactPerson}` : ""}
        </Text>
      </View>
      {!!lead.phone && (
        <Pressable
          onPress={onCall}
          hitSlop={8}
          accessibilityLabel={`Call ${lead.businessName}`}
          className="h-10 w-10 items-center justify-center rounded-full bg-brand-tint active:opacity-70"
        >
          <Icon name="phone" size={18} color={colors.brandDark} />
        </Pressable>
      )}
    </Pressable>
  );
}

// A manager's "call this lead" request: dark card so it stands apart from follow-ups.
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
        <View className="mt-2 flex-row items-center gap-4">
          <Text className="text-[12px] text-white/50">From {task.createdBy?.username || "your manager"}</Text>
          <Pressable onPress={onDone} hitSlop={8}>
            <Text className="text-[13px] font-semibold text-white/80">Mark done</Text>
          </Pressable>
        </View>
      </View>
      {!!task.lead?.phone && (
        <Pressable
          onPress={onCall}
          hitSlop={10}
          accessibilityLabel={`Call ${task.lead.businessName}`}
          className="h-11 w-11 items-center justify-center rounded-full bg-brand active:opacity-80"
        >
          <Icon name="phone" size={20} color="#fff" />
        </Pressable>
      )}
    </View>
  );
}
