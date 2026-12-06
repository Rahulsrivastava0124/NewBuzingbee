// Shared UI kit. Small, dependency-light building blocks (lucide icons only)
// so every screen is built from the same parts. See src/theme.ts for tokens.
import React from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  ActivityIndicator,
  StyleSheet,
  ViewStyle,
  TextStyle,
  TextInputProps,
  StyleProp,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
// Per-icon deep imports: Metro bundles only these ~29 icons, not the whole
// lucide set (importing from the package root pulls in all 1600+).
import type { LucideIcon } from "lucide-react-native";
import AlertTriangle from "lucide-react-native/icons/alert-triangle";
import Check from "lucide-react-native/icons/check";
import CheckCircle from "lucide-react-native/icons/check-circle";
import ChevronLeft from "lucide-react-native/icons/chevron-left";
import ChevronRight from "lucide-react-native/icons/chevron-right";
import ClipboardIcon from "lucide-react-native/icons/clipboard";
import Clock from "lucide-react-native/icons/clock";
import CloudUpload from "lucide-react-native/icons/upload-cloud";
import Headphones from "lucide-react-native/icons/headphones";
import Info from "lucide-react-native/icons/info";
import Lock from "lucide-react-native/icons/lock";
import Mail from "lucide-react-native/icons/mail";
import LogIn from "lucide-react-native/icons/log-in";
import LogOut from "lucide-react-native/icons/log-out";
import MessageCircle from "lucide-react-native/icons/message-circle";
import Mic from "lucide-react-native/icons/mic";
import Phone from "lucide-react-native/icons/phone";
import PhoneCall from "lucide-react-native/icons/phone-call";
import PhoneIncoming from "lucide-react-native/icons/phone-incoming";
import PhoneMissed from "lucide-react-native/icons/phone-missed";
import PhoneOff from "lucide-react-native/icons/phone-off";
import PhoneOutgoing from "lucide-react-native/icons/phone-outgoing";
import Plus from "lucide-react-native/icons/plus";
import Power from "lucide-react-native/icons/power";
import RefreshCw from "lucide-react-native/icons/refresh-cw";
import Search from "lucide-react-native/icons/search";
import ShieldCheck from "lucide-react-native/icons/shield-check";
import Slash from "lucide-react-native/icons/slash";
import Smartphone from "lucide-react-native/icons/smartphone";
import User from "lucide-react-native/icons/user";
import UserPlus from "lucide-react-native/icons/user-plus";
import Wifi from "lucide-react-native/icons/wifi";
import WifiOff from "lucide-react-native/icons/wifi-off";
import Zap from "lucide-react-native/icons/zap";
import { colors, radius, spacing, font, shadow } from "../theme";

// One registry for every icon the app uses. Keys are the names screens pass to
// <Icon name=…>; swapping an icon library means editing only this map.
const ICONS = {
  "alert-triangle": AlertTriangle,
  check: Check,
  "check-circle": CheckCircle,
  "chevron-left": ChevronLeft,
  "chevron-right": ChevronRight,
  clipboard: ClipboardIcon,
  clock: Clock,
  "upload-cloud": CloudUpload,
  headphones: Headphones,
  info: Info,
  lock: Lock,
  mail: Mail,
  "log-in": LogIn,
  "log-out": LogOut,
  "message-circle": MessageCircle,
  mic: Mic,
  phone: Phone,
  "phone-call": PhoneCall,
  "phone-incoming": PhoneIncoming,
  "phone-missed": PhoneMissed,
  "phone-off": PhoneOff,
  "phone-outgoing": PhoneOutgoing,
  plus: Plus,
  power: Power,
  "refresh-cw": RefreshCw,
  search: Search,
  "shield-check": ShieldCheck,
  slash: Slash,
  smartphone: Smartphone,
  user: User,
  "user-plus": UserPlus,
  wifi: Wifi,
  "wifi-off": WifiOff,
  zap: Zap,
} satisfies Record<string, LucideIcon>;

export type IconName = keyof typeof ICONS;

// Thin wrapper so the rest of the app references icons by name, not component.
export function Icon({
  name,
  size = 20,
  color = colors.text,
  strokeWidth = 2,
  fill = "none",
}: {
  name: IconName;
  size?: number;
  color?: string;
  strokeWidth?: number;
  fill?: string; // e.g. the active tab passes its color for a filled icon
}) {
  const Cmp = ICONS[name];
  return <Cmp size={size} color={color} strokeWidth={strokeWidth} fill={fill} />;
}

// ---- Screen -----------------------------------------------------------------
// Page background + safe area. `scroll` content should use <ScrollView> itself.
export function ScreenView({
  children,
  style,
  edges = ["bottom"],
}: {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  edges?: ("top" | "bottom" | "left" | "right")[];
}) {
  return (
    <SafeAreaView edges={edges} style={[{ flex: 1, backgroundColor: colors.bg }, style]}>
      {children}
    </SafeAreaView>
  );
}

// ---- Card -------------------------------------------------------------------
export function Card({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

// ---- Button -----------------------------------------------------------------
type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";

export function Button({
  label,
  onPress,
  variant = "primary",
  icon,
  loading,
  disabled,
  style,
  small,
}: {
  label: string;
  onPress?: () => void;
  variant?: ButtonVariant;
  icon?: IconName;
  loading?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  small?: boolean;
}) {
  const v = BTN[variant];
  const isDisabled = disabled || loading;
  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      // Static style (NativeWind drops function-form styles on Pressable);
      // the ripple gives tap feedback instead.
      android_ripple={{ color: "rgba(0,0,0,0.12)" }}
      style={[
        styles.btn,
        small && styles.btnSmall,
        { backgroundColor: v.bg, borderColor: v.border },
        isDisabled && { opacity: 0.5 },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={v.fg} size="small" />
      ) : (
        <>
          {icon && <Icon name={icon} size={small ? 15 : 17} color={v.fg} />}
          <Text style={[styles.btnText, small && { fontSize: 14 }, { color: v.fg }]}>{label}</Text>
        </>
      )}
    </Pressable>
  );
}

const BTN: Record<ButtonVariant, { bg: string; fg: string; border: string }> = {
  primary: { bg: colors.brand, fg: colors.onBrand, border: colors.brand },
  secondary: { bg: colors.surface, fg: colors.brand, border: colors.borderStrong },
  ghost: { bg: "transparent", fg: colors.brand, border: "transparent" },
  danger: { bg: colors.dangerTint, fg: colors.danger, border: colors.dangerTint },
};

// ---- Badge / Chip -----------------------------------------------------------
export function Badge({
  label,
  fg = colors.textMuted,
  bg = colors.surfaceAlt,
  icon,
  style,
}: {
  label: string;
  fg?: string;
  bg?: string;
  icon?: IconName;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[styles.badge, { backgroundColor: bg }, style]}>
      {icon && <Icon name={icon} size={11} color={fg} />}
      <Text style={[styles.badgeText, { color: fg }]}>{label}</Text>
    </View>
  );
}

// ---- Avatar (initials) ------------------------------------------------------
export function Avatar({ name, size = 44 }: { name: string; size?: number }) {
  const initials = (name || "?")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");
  return (
    <View style={[styles.avatar, { width: size, height: size, borderRadius: size / 2 }]}>
      <Text style={[styles.avatarText, { fontSize: size * 0.38 }]}>{initials || "?"}</Text>
    </View>
  );
}

// ---- Icon circle ------------------------------------------------------------
export function IconCircle({
  name,
  fg = colors.brand,
  bg = colors.brandTint,
  size = 40,
}: {
  name: IconName;
  fg?: string;
  bg?: string;
  size?: number;
}) {
  return (
    <View style={[styles.iconCircle, { width: size, height: size, borderRadius: size / 2, backgroundColor: bg }]}>
      <Icon name={name} size={size * 0.46} color={fg} />
    </View>
  );
}

// ---- Input ------------------------------------------------------------------
export function Input({
  label,
  error,
  style,
  ...props
}: {
  label?: string;
  error?: string;
} & TextInputProps) {
  return (
    <View>
      {label ? <Text style={styles.inputLabel}>{label}</Text> : null}
      <TextInput
        placeholderTextColor={colors.textFaint}
        style={[styles.input, error ? styles.inputError : null, style]}
        {...props}
      />
      {error ? <Text style={styles.inputErrorText}>{error}</Text> : null}
    </View>
  );
}

// ---- Section header ---------------------------------------------------------
export function SectionHeader({ title, action }: { title: string; action?: React.ReactNode }) {
  return (
    <View style={styles.sectionHeader}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {action}
    </View>
  );
}

// ---- Empty state ------------------------------------------------------------
export function EmptyState({
  icon,
  title,
  subtitle,
}: {
  icon: IconName;
  title: string;
  subtitle?: string;
}) {
  return (
    <View style={styles.empty}>
      <IconCircle name={icon} size={64} bg={colors.surfaceAlt} fg={colors.textFaint} />
      <Text style={styles.emptyTitle}>{title}</Text>
      {subtitle ? <Text style={styles.emptySub}>{subtitle}</Text> : null}
    </View>
  );
}

// ---- Full-screen loader -----------------------------------------------------
export function Loader() {
  return (
    <View style={styles.loader}>
      <ActivityIndicator color={colors.brand} size="large" />
    </View>
  );
}

// Icon is exported above.

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    ...shadow.card,
  },
  btn: {
    overflow: "hidden", // clip the press ripple to the rounded shape
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
    borderRadius: radius.md,
    paddingVertical: 15,
    paddingHorizontal: spacing.lg,
    borderWidth: 1,
  },
  btnSmall: { paddingVertical: 9, paddingHorizontal: spacing.md, borderRadius: radius.sm },
  btnText: { fontSize: 16, fontWeight: "700" },
  badge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: radius.pill,
    alignSelf: "flex-start",
  },
  badgeText: { fontSize: 12, fontWeight: "700", letterSpacing: 0.2 },
  avatar: { backgroundColor: colors.brandTint, alignItems: "center", justifyContent: "center" },
  avatarText: { color: colors.brandDark, fontWeight: "800" },
  iconCircle: { alignItems: "center", justifyContent: "center" },
  inputLabel: { ...font.bodyStrong, color: colors.text, marginBottom: 6 },
  input: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: radius.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: 13,
    fontSize: 16,
    color: colors.text,
  },
  inputError: { borderColor: colors.danger },
  inputErrorText: { color: colors.danger, fontSize: 13, marginTop: 5, fontWeight: "500" },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: spacing.md,
  },
  sectionTitle: { ...font.h3, color: colors.text },
  empty: { alignItems: "center", justifyContent: "center", paddingVertical: 64, paddingHorizontal: spacing.xl, gap: spacing.md },
  emptyTitle: { ...font.h3, color: colors.text, textAlign: "center" },
  emptySub: { ...font.body, color: colors.textMuted, textAlign: "center", lineHeight: 21 },
  loader: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.bg },
});
