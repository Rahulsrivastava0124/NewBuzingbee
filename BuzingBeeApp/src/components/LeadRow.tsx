// One lead in a list panel (Leads tab): name, temperature + contact, when the
// next follow-up is, and a call button. Rows share one white panel; pass
// first/last so only the panel's ends are rounded. Same look as Today's rows.
import React from "react";
import { View, Text, Pressable } from "react-native";
import type { Lead } from "../types";
import { Icon } from "./ui";
import { colors, tempTone } from "../theme";

export const TEMP_LABEL: Record<Lead["temperature"], string> = {
  hot: "Hot",
  warm: "Warm",
  cold: "Cold",
  "not-qualified": "Not qualified",
};

// Next follow-up in a few characters, or null when none is set.
export const dueSoon = (iso: string | null) => {
  if (!iso) return null;
  const d = new Date(iso);
  const today = new Date();
  const days = Math.round((d.setHours(0, 0, 0, 0) - today.setHours(0, 0, 0, 0)) / 86400000);
  if (days < 0) return { label: `${-days}d late`, overdue: true };
  if (days === 0) return { label: "Today", overdue: false };
  if (days === 1) return { label: "Tomorrow", overdue: false };
  return { label: `In ${days}d`, overdue: false };
};

export default function LeadRow({
  lead,
  first,
  last,
  onPress,
  onCall,
}: {
  lead: Lead;
  first: boolean;
  last: boolean;
  onPress: () => void;
  onCall: () => void;
}) {
  const tone = tempTone[lead.temperature] ?? tempTone["not-qualified"];
  const due = dueSoon(lead.nextFollowUpAt);
  return (
    <Pressable
      onPress={onPress}
      className={`flex-row items-center bg-card px-4 py-3.5 active:bg-bg ${first ? "rounded-t-2xl" : ""} ${
        last ? "rounded-b-2xl" : "border-b border-hair"
      }`}
    >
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
      {due && (
        <Text
          className="mr-3 text-[13px] font-semibold"
          style={{ color: due.overdue ? colors.danger : colors.textMuted, fontVariant: ["tabular-nums"] }}
        >
          {due.label}
        </Text>
      )}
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
