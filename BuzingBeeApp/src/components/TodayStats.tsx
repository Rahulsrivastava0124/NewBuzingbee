import React from "react";
import { View, Text } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { getMyStats } from "../api/mobile";
import StatRing from "./StatRing";
import CallGauge from "./CallGauge";

// Ring gradients
const RING = {
  time: ["#3B4BD8", "#7C8CFF"],
  calls: ["#0EA5E9", "#38D2F5"],
  followUps: ["#F43F5E", "#FB7A8F"],
  money: ["#10B981", "#5EE0B0"],
} as const;

export const fmtTalk = (sec: number) => {
  const h = Math.floor(sec / 3600);
  const m = Math.round((sec % 3600) / 60);
  return h ? `${h}h ${m}m` : `${m}m`;
};
const rupees = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;

// Today's numbers as four animated rings: talk time vs the 7-day average,
// calls connected, follow-ups done vs due, and (telecallers) today's incentive.
export default function TodayStats() {
  const { data } = useQuery({ queryKey: ["my-stats"], queryFn: getMyStats, refetchInterval: 60_000 });
  if (!data) return null;
  const { talk, calls, followUps, incentive } = data;
  const fuTotal = followUps.pending + followUps.doneToday;

  return (
    <View className="gap-2.5">
      <CallGauge periods={data.periods} />
      <Text className="mt-3 text-[15px] font-bold text-ink">Today</Text>
      {/* Calling: talk time against the 7-day average, and calls connected */}
      <View className="flex-row">
        <StatRing
          label="Calling"
          value=""
          progress={talk.avgSec ? talk.todaySec / talk.avgSec : talk.todaySec ? 1 : 0}
          color={RING.time}
          size={68}
        >
          <View className="flex-1 flex-row">
            <Metric label="Talk time" value={fmtTalk(talk.todaySec)} sub={`avg ${fmtTalk(talk.avgSec)}/day`} />
            <Metric label="Connected" value={`${calls.connected}/${calls.today}`} sub={`avg ${calls.avg} calls/day`} />
          </View>
        </StatRing>
      </View>
      <View className="flex-row gap-2.5">
        <StatRing
          label="Follow-ups due"
          value={String(followUps.pending)}
          sub={`${followUps.doneToday} done today`}
          progress={fuTotal ? followUps.doneToday / fuTotal : 0}
          color={RING.followUps}
        />
        {incentive ? (
          <StatRing
            label="Incentive"
            value={rupees(incentive.today)}
            sub={`today · ${rupees(incentive.month)} month`}
            progress={incentive.month ? incentive.today / incentive.month : 0}
            color={RING.money}
          />
        ) : (
          <StatRing
            label="New leads"
            value={String(data.newLeads)}
            sub="not called yet"
            progress={0}
            color={RING.money}
          />
        )}
      </View>
    </View>
  );
}

function Metric({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <View className="flex-1">
      <Text className="text-[12px] font-semibold text-muted">{label}</Text>
      <Text className="text-[20px] font-extrabold text-ink" numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Text>
      <Text className="text-[11px] text-muted" numberOfLines={1}>
        {sub}
      </Text>
    </View>
  );
}
