import React from "react";
import { View, Text, Pressable, ScrollView, Alert } from "react-native";
import Constants from "expo-constants";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { RootProps } from "../navigation";
import { getProfile } from "../api/mobile";
import { logout } from "../api/auth";
import { stopCapture } from "../device";
import { BBCapture } from "../capture/BBCapture";
import { Avatar, Icon, Loader, type IconName } from "../components/ui";
import { colors } from "../theme";

const ROLE_LABEL = { super: "Super admin", admin: "Admin", team: "Team" } as const;

// Who is signed in, this phone's capture state, and sign out.
export default function ProfileScreen({ navigation }: RootProps<"Profile">) {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ["me"], queryFn: getProfile, staleTime: Infinity });
  const me = data?.admin;

  const signOut = () =>
    Alert.alert("Sign out?", "You'll need a new WhatsApp code to sign back in.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Sign out",
        style: "destructive",
        onPress: async () => {
          await stopCapture();
          await logout();
          qc.clear(); // drop this user's cached leads/profile
          navigation.reset({ index: 0, routes: [{ name: "Login" }] });
        },
      },
    ]);

  if (isLoading) return <Loader />;

  return (
    <ScrollView className="flex-1 bg-bg" contentContainerClassName="p-5 pb-10 gap-5">
      {/* Identity */}
      <View className="items-center rounded-3xl border border-hair bg-card px-5 py-7" style={{ elevation: 1 }}>
        <Avatar name={me?.username || "?"} size={76} />
        <Text className="mt-3 text-[22px] font-extrabold text-ink">{me?.username || "Signed in"}</Text>
        {me?.role && (
          <View className="mt-2 rounded-full bg-brand-tint px-3 py-1">
            <Text className="text-[12px] font-bold text-brand-dark">{ROLE_LABEL[me.role]}</Text>
          </View>
        )}
      </View>

      {/* Contact */}
      <Section title="Account">
        <Row icon="phone" label="Mobile" value={me?.phone || "Not added"} />
        <Row icon="mail" label="Email" value={me?.email || "Not added"} />
      </Section>

      {/* This phone */}
      <Section title="This phone">
        <Row
          icon="shield-check"
          label="Call capture"
          value={BBCapture.available ? "On" : "Off in Expo Go"}
        />
        <Row icon="smartphone" label="App version" value={Constants.expoConfig?.version ?? "—"} />
        <Row
          icon="refresh-cw"
          label="Sync status"
          onPress={() => navigation.navigate("Main", { screen: "Sync" })}
        />
      </Section>

      <Pressable
        onPress={signOut}
        className="flex-row items-center justify-center gap-2 rounded-2xl border border-hair bg-card py-4 active:opacity-80"
      >
        <Icon name="log-out" size={18} color={colors.danger} />
        <Text className="text-[16px] font-bold" style={{ color: colors.danger }}>
          Sign out
        </Text>
      </Pressable>
    </ScrollView>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View>
      <Text className="mb-2 ml-1 text-[12px] font-bold uppercase tracking-[1px] text-faint">{title}</Text>
      <View className="overflow-hidden rounded-2xl border border-hair bg-card">{children}</View>
    </View>
  );
}

// One line: icon, label, and either a value or a chevron when it opens something.
function Row({ icon, label, value, onPress }: { icon: IconName; label: string; value?: string; onPress?: () => void }) {
  const body = (
    <View className="flex-row items-center gap-3 border-b border-hair px-4 py-3.5">
      <Icon name={icon} size={18} color={colors.textMuted} />
      <Text className="flex-1 text-[15px] text-ink">{label}</Text>
      {value !== undefined && (
        <Text className="text-[14px] text-muted" numberOfLines={1}>
          {value}
        </Text>
      )}
      {onPress && <Icon name="chevron-right" size={18} color={colors.textFaint} />}
    </View>
  );
  return onPress ? (
    <Pressable onPress={onPress} className="active:bg-bg">
      {body}
    </Pressable>
  ) : (
    body
  );
}
