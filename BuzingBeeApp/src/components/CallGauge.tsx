import React, { useEffect, useRef, useState } from "react";
import { View, Text, Pressable, Animated, Easing } from "react-native";
import Svg, { Defs, LinearGradient, Path, Stop } from "react-native-svg";
import type { CallSplit } from "../api/mobile";

// Premium palette for the stats (indigo family, like a banking app)
export const GAUGE = {
  inbound: ["#3B4BD8", "#5563F0"],
  outbound: ["#5E7BFF", "#8DA4FF"],
  unanswered: ["#B4C1FF", "#D3DBFF"],
  ink: "#1B2140",
  sub: "#7B83A6",
  track: "#EEF1FB",
} as const;

const PERIODS = [
  { key: "today", label: "Today" },
  { key: "week", label: "7 days" },
  { key: "month", label: "This month" },
] as const;
type Period = (typeof PERIODS)[number]["key"];

const W = 300;
const R = 112;
const STROKE = 30;
const CX = W / 2;
const CY = R + STROKE / 2 + 4;
const CAP = STROKE / 2 / R; // angle a round line cap reaches past its end
const GAP = 2 * CAP + 0.05; // radians between segments, caps included

// Point on the top half-circle: a = 0 is the left end, π the right end
const pt = (a: number) => ({ x: CX - R * Math.cos(a), y: CY - R * Math.sin(a) });
const arc = (a1: number, a2: number) => {
  const p1 = pt(a1);
  const p2 = pt(a2);
  return `M ${p1.x} ${p1.y} A ${R} ${R} 0 0 1 ${p2.x} ${p2.y}`;
};
const mins = (sec: number) => Math.round(sec / 60);

// Call minutes for the period as a half-circle gauge: inbound, outbound and a
// slice for unanswered calls, drawn in with an animation, total counting up.
export default function CallGauge({ periods }: { periods: Record<Period, CallSplit> }) {
  const [period, setPeriod] = useState<Period>("month");
  const d = periods[period];
  const talkSec = d.inboundSec + d.outboundSec;
  const unPct = d.calls ? Math.round((d.unanswered / d.calls) * 100) : 0;

  // Arc shares: minutes in/out, and unanswered as its share of calls
  const unWeight = talkSec ? (talkSec * unPct) / Math.max(1, 100 - unPct) : d.unanswered ? 1 : 0;
  const weights = [d.inboundSec, d.outboundSec, unWeight];
  const total = weights.reduce((a, b) => a + b, 0);

  const anim = useRef(new Animated.Value(0)).current;
  const [t, setT] = useState(0);
  useEffect(() => {
    const id = anim.addListener(({ value }) => setT(value));
    anim.setValue(0);
    Animated.timing(anim, {
      toValue: 1,
      duration: 1100,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
    return () => anim.removeListener(id);
  }, [anim, period, total]);

  // Segments laid end to end across π, each revealed as t sweeps left → right
  const segs: { from: number; to: number; colors: readonly string[]; key: string }[] = [];
  if (total > 0) {
    const live = weights.filter((w) => w > 0).length;
    const span = Math.PI - 2 * CAP - GAP * (live - 1);
    let a = CAP;
    weights.forEach((w, i) => {
      if (w <= 0) return;
      const len = (w / total) * span;
      segs.push({
        from: a,
        to: a + Math.max(len, 0.001),
        colors: [GAUGE.inbound, GAUGE.outbound, GAUGE.unanswered][i],
        key: String(i),
      });
      a += len + GAP;
    });
  }
  const sweep = CAP + t * (Math.PI - 2 * CAP);

  return (
    <View
      className="mt-4 rounded-[28px] bg-white px-5 pb-5 pt-4"
      style={{
        shadowColor: "#3B4BD8",
        shadowOpacity: 0.12,
        shadowRadius: 24,
        shadowOffset: { width: 0, height: 10 },
        elevation: 6,
      }}
    >
      {/* Period switch */}
      <View className="flex-row self-center rounded-full p-1" style={{ backgroundColor: GAUGE.track }}>
        {PERIODS.map((p) => {
          const on = p.key === period;
          return (
            <Pressable
              key={p.key}
              onPress={() => setPeriod(p.key)}
              className="rounded-full px-4 py-1.5"
              style={on ? { backgroundColor: GAUGE.inbound[0] } : undefined}
            >
              <Text className="text-[13px] font-bold" style={{ color: on ? "#fff" : GAUGE.sub }}>
                {p.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Gauge */}
      <View className="mt-3 items-center">
        <Svg width={W} height={CY + 30}>
          <Defs>
            {[GAUGE.inbound, GAUGE.outbound, GAUGE.unanswered].map((c, i) => (
              <LinearGradient key={i} id={`g${i}`} x1="0" y1="1" x2="1" y2="0">
                <Stop offset="0" stopColor={c[0]} />
                <Stop offset="1" stopColor={c[1]} />
              </LinearGradient>
            ))}
          </Defs>
          <Path
            d={arc(CAP, Math.PI - CAP)}
            stroke={GAUGE.track}
            strokeWidth={STROKE}
            strokeLinecap="round"
            fill="none"
          />
          {segs.map((s) =>
            sweep > s.from - CAP ? (
              <Path
                key={s.key}
                d={arc(s.from, Math.max(s.from + 0.001, Math.min(s.to, sweep)))}
                stroke={`url(#g${s.key})`}
                strokeWidth={STROKE}
                strokeLinecap="round"
                fill="none"
              />
            ) : null,
          )}
        </Svg>
        <View className="absolute items-center" style={{ top: CY - 60 }}>
          <Text className="text-[13px] font-semibold" style={{ color: GAUGE.sub }}>
            Total, min
          </Text>
          <Text className="text-[40px] font-extrabold leading-[46px] tracking-tight" style={{ color: GAUGE.ink }}>
            {Math.round(mins(talkSec) * t).toLocaleString("en-IN")}
          </Text>
          <Text className="text-[12px] font-semibold" style={{ color: GAUGE.sub }}>
            {d.calls.toLocaleString("en-IN")} calls
          </Text>
        </View>
      </View>

      {/* Legend with bars */}
      <View className="mt-4 flex-row gap-4">
        <Legend
          label="Inbound"
          value={mins(d.inboundSec).toLocaleString("en-IN")}
          unit="min"
          share={talkSec ? d.inboundSec / talkSec : 0}
          color={GAUGE.inbound[0]}
          t={t}
        />
        <Legend
          label="Outbound"
          value={mins(d.outboundSec).toLocaleString("en-IN")}
          unit="min"
          share={talkSec ? d.outboundSec / talkSec : 0}
          color={GAUGE.outbound[0]}
          t={t}
        />
        <Legend label="Unanswered" value={`${unPct}`} unit="%" share={unPct / 100} color={GAUGE.unanswered[0]} t={t} />
      </View>
    </View>
  );
}

function Legend({
  label,
  value,
  unit,
  share,
  color,
  t,
}: {
  label: string;
  value: string;
  unit: string;
  share: number;
  color: string;
  t: number;
}) {
  return (
    <View className="flex-1">
      <Text className="text-[20px] font-extrabold" style={{ color: GAUGE.ink }}>
        {value}
        <Text className="text-[12px] font-semibold" style={{ color: GAUGE.sub }}>
          {" "}
          {unit}
        </Text>
      </Text>
      <View className="mt-1.5 h-1.5 overflow-hidden rounded-full" style={{ backgroundColor: GAUGE.track }}>
        <View
          className="h-full rounded-full"
          style={{ width: `${Math.max(0, Math.min(1, share)) * 100 * t}%`, backgroundColor: color }}
        />
      </View>
      <Text className="mt-1 text-[12px]" style={{ color: GAUGE.sub }}>
        {label} calls
      </Text>
    </View>
  );
}
