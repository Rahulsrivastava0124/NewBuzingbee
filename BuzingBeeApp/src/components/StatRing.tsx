import React, { useEffect, useRef } from "react";
import { View, Text, Animated, Easing } from "react-native";
import Svg, { Circle, Defs, LinearGradient, Stop } from "react-native-svg";

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

// A stat card with a ring that fills (animated) to `progress` (0..1).
export default function StatRing({
  label,
  value,
  sub,
  progress,
  color,
  size = 56,
  children,
}: {
  label: string;
  value: string;
  sub?: string;
  progress: number;
  color: readonly [string, string]; // gradient start → end
  size?: number;
  children?: React.ReactNode; // replaces the text column (wide cards)
}) {
  const stroke = 6;
  const r = (size - stroke) / 2;
  const length = 2 * Math.PI * r;
  const anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(anim, {
      toValue: Math.max(0, Math.min(1, progress || 0)),
      duration: 900,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
  }, [anim, progress]);

  const offset = anim.interpolate({ inputRange: [0, 1], outputRange: [length, 0] });

  return (
    <View
      className="flex-1 flex-row items-center gap-3 rounded-[22px] bg-white p-3.5"
      style={{
        shadowColor: color[0],
        shadowOpacity: 0.12,
        shadowRadius: 14,
        shadowOffset: { width: 0, height: 6 },
        elevation: 3,
      }}
    >
      <View style={{ width: size, height: size }}>
        <Svg width={size} height={size} style={{ transform: [{ rotate: "-90deg" }] }}>
          <Defs>
            <LinearGradient id={`ring-${label}`} x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0" stopColor={color[0]} />
              <Stop offset="1" stopColor={color[1]} />
            </LinearGradient>
          </Defs>
          <Circle cx={size / 2} cy={size / 2} r={r} stroke={`${color[0]}22`} strokeWidth={stroke} fill="none" />
          <AnimatedCircle
            cx={size / 2}
            cy={size / 2}
            r={r}
            stroke={`url(#ring-${label})`}
            strokeWidth={stroke}
            fill="none"
            strokeLinecap="round"
            strokeDasharray={`${length} ${length}`}
            strokeDashoffset={offset}
          />
        </Svg>
        <View className="absolute inset-0 items-center justify-center">
          <Text className="text-[11px] font-bold" style={{ color: color[0] }}>
            {Math.round(Math.min(1, progress || 0) * 100)}%
          </Text>
        </View>
      </View>
      {children ?? (
        <View className="flex-1">
          <Text className="text-[12px] font-semibold text-muted" numberOfLines={1}>
            {label}
          </Text>
          <Text className="text-[19px] font-extrabold text-ink" numberOfLines={1} adjustsFontSizeToFit>
            {value}
          </Text>
          {sub ? (
            <Text className="text-[11px] text-muted" numberOfLines={2}>
              {sub}
            </Text>
          ) : null}
        </View>
      )}
    </View>
  );
}
