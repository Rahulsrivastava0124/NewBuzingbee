// Custom bottom tab bar: four labelled tabs with a raised center "+" that opens
// the New lead screen. Matches the Today-style home design.
import React from "react";
import { View, Text, Pressable } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { BottomTabBarProps } from "@react-navigation/bottom-tabs";
import { Icon, type IconName } from "./ui";
import { colors } from "../theme";

const TAB_META: Record<string, { label: string; icon: IconName }> = {
  Today: { label: "Today", icon: "zap" },
  Leads: { label: "Leads", icon: "user" },
  Calls: { label: "Calls", icon: "phone-incoming" },
  Sync: { label: "Sync", icon: "refresh-cw" },
};

export default function TabBar({ state, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const routes = state.routes;
  // Split the 4 tabs around the centre "+": [Today, Leads] + FAB + [Calls, Sync]
  const mid = Math.ceil(routes.length / 2);
  const left = routes.slice(0, mid);
  const right = routes.slice(mid);

  const renderTab = (route: (typeof routes)[number], index: number) => {
    const focused = state.index === index;
    const meta = TAB_META[route.name] ?? { label: route.name, icon: "zap" as IconName };
    const onPress = () => {
      const event = navigation.emit({ type: "tabPress", target: route.key, canPreventDefault: true });
      if (!focused && !event.defaultPrevented) navigation.navigate(route.name);
    };
    return (
      <Pressable key={route.key} onPress={onPress} className="flex-1 items-center justify-center gap-1 py-1">
        <Icon name={meta.icon} size={22} color={focused ? colors.text : colors.textFaint} fill={focused && route.name !== "Sync" ? colors.text : "none"} />
        <Text className={`text-[11px] ${focused ? "font-bold text-ink" : "text-faint"}`}>{meta.label}</Text>
      </Pressable>
    );
  };

  return (
    <View
      className="flex-row items-center border-t border-hair bg-card px-2 pt-2"
      style={{ paddingBottom: Math.max(insets.bottom, 10) }}
    >
      {left.map((r, i) => renderTab(r, i))}

      {/* Spacer keeps the four tabs evenly spaced around the centre button */}
      <View className="flex-1" />

      {right.map((r, i) => renderTab(r, mid + i))}

      {/* Centre "+": 64px circle whose centre sits exactly on the top border
          (top = -32 = half its height). */}
      <View pointerEvents="box-none" className="absolute left-0 right-0 items-center" style={{ top: -32 }}>
        <Pressable
          onPress={() => navigation.getParent()?.navigate("NewLead")}
          className="h-16 w-16 items-center justify-center rounded-full bg-ink active:opacity-80"
          style={{
            shadowColor: "#0B1220",
            shadowOpacity: 0.2,
            shadowRadius: 8,
            shadowOffset: { width: 0, height: 4 },
            elevation: 6,
          }}
        >
          <Icon name="plus" size={28} color="#fff" />
        </Pressable>
      </View>
    </View>
  );
}
