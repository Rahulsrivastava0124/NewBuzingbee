import React from "react";
import { View, Text, Pressable } from "react-native";
import { downloadUpdate, useAppUpdate } from "../update";
import { Icon } from "./ui";
import { colors } from "../theme";

// Shown on Today when a newer build is ready; nothing otherwise.
export default function UpdateBanner() {
  const { update } = useAppUpdate();
  if (!update) return null;
  return (
    <Pressable
      onPress={() => downloadUpdate().catch(() => {})}
      accessibilityRole="button"
      accessibilityLabel={`Update the app to version ${update}`}
      className="mt-3 flex-row items-center gap-3 rounded-2xl bg-brand-tint px-4 py-3 active:opacity-80"
    >
      <Icon name="refresh-cw" size={20} color={colors.text} />
      <View className="flex-1">
        <Text className="text-[15px] font-bold text-ink">New version {update} is ready</Text>
        <Text className="mt-0.5 text-[13px] leading-[18px] text-muted">Download it, then open the file to install.</Text>
      </View>
      <Text className="text-[15px] font-bold text-brand-dark">Update</Text>
    </Pressable>
  );
}
