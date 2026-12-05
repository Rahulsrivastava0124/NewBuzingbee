// Bottom sheet shown after a call: tap how it went. "Connected" means the call
// was answered (recorded automatically on the managed build); the others are the
// reason it didn't connect, which gets logged against the lead.
import React from "react";
import { View, Text, Pressable, Modal, StyleSheet } from "react-native";
import { Icon, type IconName } from "./ui";
import { colors, spacing, radius, font, shadow } from "../theme";

export type CallOutcome = "connected" | "no-answer" | "busy" | "switched-off" | "wrong-number";

const OPTIONS: { key: CallOutcome; label: string; icon: IconName; tone: string; bg: string }[] = [
  { key: "connected", label: "Connected — answered", icon: "check-circle", tone: colors.success, bg: colors.successTint },
  { key: "no-answer", label: "No answer", icon: "phone-missed", tone: colors.textMuted, bg: colors.surfaceAlt },
  { key: "busy", label: "Busy", icon: "phone-off", tone: colors.textMuted, bg: colors.surfaceAlt },
  { key: "switched-off", label: "Switched off", icon: "power", tone: colors.textMuted, bg: colors.surfaceAlt },
  { key: "wrong-number", label: "Wrong number", icon: "slash", tone: colors.danger, bg: colors.dangerTint },
];

export default function OutcomeSheet({
  visible,
  title,
  onPick,
  onClose,
}: {
  visible: boolean;
  title: string;
  onPick: (outcome: CallOutcome) => void;
  onClose: () => void;
}) {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} />
      <View style={styles.sheet}>
        <View style={styles.handle} />
        <Text style={styles.title}>How did the call go?</Text>
        <Text style={styles.sub} numberOfLines={1}>
          {title}
        </Text>
        <View style={styles.options}>
          {OPTIONS.map((o) => (
            <Pressable
              key={o.key}
              onPress={() => onPick(o.key)}
              style={styles.option}
              android_ripple={{ color: colors.surfaceAlt }}
            >
              <View style={[styles.optionIcon, { backgroundColor: o.bg }]}>
                <Icon name={o.icon} size={18} color={o.tone} />
              </View>
              <Text style={styles.optionLabel}>{o.label}</Text>
            </Pressable>
          ))}
        </View>
        <Pressable onPress={onClose} style={styles.cancel} hitSlop={8}>
          <Text style={styles.cancelText}>Not now</Text>
        </Pressable>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: "rgba(10,12,16,0.35)" },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    padding: spacing.xl,
    paddingBottom: spacing.xxl,
    gap: spacing.xs,
    ...shadow.floating,
  },
  handle: { alignSelf: "center", width: 40, height: 4, borderRadius: 2, backgroundColor: colors.borderStrong, marginBottom: spacing.md },
  title: { ...font.h2, color: colors.text },
  sub: { ...font.small, color: colors.textMuted, marginBottom: spacing.md },
  options: { gap: spacing.sm },
  option: {
    overflow: "hidden", // clip the press ripple to the rounded shape
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  optionIcon: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  optionLabel: { ...font.bodyStrong, color: colors.text, flex: 1 },
  cancel: { alignSelf: "center", marginTop: spacing.lg, paddingVertical: spacing.sm },
  cancelText: { ...font.bodyStrong, color: colors.textMuted },
});
