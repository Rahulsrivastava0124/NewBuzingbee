import React from "react";
import { View, Text, Pressable, ScrollView, Alert } from "react-native";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { RootProps } from "../navigation";
import { getProfile } from "../api/mobile";
import { logout } from "../api/auth";
import { stopCapture } from "../device";
import { BBCapture } from "../capture/BBCapture";
import { Avatar, Icon, Loader } from "../components/ui";
import HrProfile from "../components/HrProfile";
import { colors } from "../theme";
import { APP_VERSION, downloadUpdate, useAppUpdate } from "../update";

const ROLE_LABEL = { super: "Super Admin", admin: "Admin", team: "Team Member" } as const;

// Who is signed in, this phone's capture state, and sign out.
export default function ProfileScreen({ navigation }: RootProps<"Profile">) {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ["me"], queryFn: getProfile, staleTime: Infinity });
  const me = data?.admin;

  const { update, checking, check } = useAppUpdate();
  const updateApp = async () => {
    try {
      if (update || (await check())) await downloadUpdate();
      else Alert.alert("You're up to date", `Version ${APP_VERSION} is the latest.`);
    } catch {
      Alert.alert("Couldn't check for updates", "Check your internet connection and try again.");
    }
  };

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
    <ScrollView className="flex-1 bg-bg" contentContainerClassName="px-5 pb-10 pt-6">
      {/* Who is signed in */}
      <View className="flex-row items-center gap-4">
        <Avatar name={me?.username || "?"} size={60} />
        <View className="flex-1">
          <Text className="text-[26px] font-extrabold leading-[32px] tracking-tight text-ink" numberOfLines={1}>
            {me?.username || "Signed in"}
          </Text>
          {me?.role && (
            // Super admin gets a dark badge with a shield so it stands apart.
            <View
              className={`mt-1.5 flex-row items-center gap-1 self-start rounded-full px-3 py-1 ${
                me.role === "super" ? "bg-ink" : "bg-brand-tint"
              }`}
            >
              {me.role === "super" && <Icon name="shield-check" size={13} color={colors.brand} />}
              <Text className={`text-[12px] font-bold ${me.role === "super" ? "text-white" : "text-brand-dark"}`}>
                {ROLE_LABEL[me.role]}
              </Text>
            </View>
          )}
        </View>
      </View>

      {/* Telecallers: emp ID, salary, leaves, salary slips */}
      <HrProfile />

      <Section title="Account">
        <Row label="Mobile" value={me?.phone || "Not added"} />
        <Row label="Email" value={me?.email || "Not added"} last />
      </Section>

      <Section title="This phone">
        <Row label="Call capture" value={BBCapture.available ? "On" : "Off in Expo Go"} />
        <Row label="App version" value={APP_VERSION} />
        <Row
          label={update ? `Update to ${update}` : "Check for updates"}
          value={checking ? "Checking..." : update ? "New" : ""}
          onPress={updateApp}
        />
        <Row label="Sync status" onPress={() => navigation.navigate("Main", { screen: "Sync" })} last />
      </Section>

      <Pressable onPress={signOut} className="mt-7 items-center rounded-2xl bg-card py-3.5 active:bg-hair">
        <Text className="text-[16px] font-semibold" style={{ color: colors.danger }}>
          Sign out
        </Text>
      </Pressable>
    </ScrollView>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <>
      <Text className="mb-2 mt-7 text-[15px] font-bold text-ink">{title}</Text>
      <View className="overflow-hidden rounded-2xl bg-card">{children}</View>
    </>
  );
}

// Label on the left; a value, or a chevron when the row opens something.
function Row({ label, value, onPress, last }: { label: string; value?: string; onPress?: () => void; last?: boolean }) {
  const body = (
    <View className={`flex-row items-center gap-3 px-4 py-3.5 ${last ? "" : "border-b border-hair"}`}>
      <Text className="flex-1 text-[15px] text-ink">{label}</Text>
      {value !== undefined && (
        <Text className="shrink text-[15px] text-muted" numberOfLines={1}>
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
