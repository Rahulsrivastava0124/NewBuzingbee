// One lead row, shared by the Leads list and the Today screen so they look and
// behave identically: tap opens the lead, the round button starts the call flow.
// Built with NativeWind classes (same system as the rest of the Today UI).
import React from "react";
import { View, Text, Pressable } from "react-native";
import type { Lead } from "../types";
import { Avatar, Badge, Icon } from "./ui";
import { colors, tempTone } from "../theme";

export const dueSoon = (iso: string | null) => {
  if (!iso) return null;
  const d = new Date(iso);
  const today = new Date();
  const days = Math.floor((d.setHours(0, 0, 0, 0) - today.setHours(0, 0, 0, 0)) / 86400000);
  if (days < 0) return { label: `Overdue ${-days}d`, overdue: true };
  if (days === 0) return { label: "Due today", overdue: false };
  if (days === 1) return { label: "Due tomorrow", overdue: false };
  return { label: `Due in ${days}d`, overdue: false };
};

export default function LeadRow({
  lead,
  onPress,
  onCall,
}: {
  lead: Lead;
  onPress: () => void;
  onCall: () => void;
}) {
  const tone = tempTone[lead.temperature] || tempTone["not-qualified"];
  const due = dueSoon(lead.nextFollowUpAt);
  return (
    <Pressable
      onPress={onPress}
      className="flex-row items-center gap-3 rounded-2xl border border-hair bg-card p-3 active:bg-bg"
      style={{ elevation: 1 }}
    >
      <Avatar name={lead.businessName} size={44} />

      <View className="flex-1">
        <Text className="text-[16px] font-semibold text-ink" numberOfLines={1}>
          {lead.businessName}
        </Text>
        <Text className="mt-0.5 text-[13px] text-muted" numberOfLines={1}>
          {lead.contactPerson || "No contact"} · {lead.phone || "no phone"}
        </Text>
        <View className="mt-1.5 flex-row flex-wrap gap-1.5">
          <Badge label={lead.temperature} fg={tone.fg} bg={tone.bg} />
          {due && (
            <Badge
              label={due.label}
              icon="clock"
              fg={due.overdue ? colors.danger : colors.textMuted}
              bg={due.overdue ? colors.dangerTint : colors.surfaceAlt}
            />
          )}
        </View>
      </View>

      {!!lead.phone && (
        <Pressable
          onPress={onCall}
          hitSlop={10}
          className="h-12 w-12 items-center justify-center rounded-full bg-brand active:opacity-80"
        >
          <Icon name="phone" size={20} color="#fff" />
        </Pressable>
      )}
    </Pressable>
  );
}
