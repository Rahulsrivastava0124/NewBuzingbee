import React, { useEffect, useState } from "react";
import { StatusBar } from "react-native";
import { NavigationContainer, DefaultTheme, createNavigationContainerRef } from "@react-navigation/native";
import * as Notifications from "expo-notifications";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { getToken } from "./api/auth";
import { ensureDeviceRegistered, requestAllPermissions, startCapture } from "./device";
import { pushData, type PushData } from "./push";
import { colors, navTheme } from "./theme";
import { Loader } from "./components/ui";
import TabBar from "./components/TabBar";
import type { RootStackParamList, TabParamList } from "./navigation";
import TodayScreen from "./screens/TodayScreen";
import LoginScreen from "./screens/LoginScreen";
import ConsentScreen from "./screens/ConsentScreen";
import LeadListScreen from "./screens/LeadListScreen";
import LeadDetailScreen from "./screens/LeadDetailScreen";
import RecentCallsScreen from "./screens/RecentCallsScreen";
import SyncStatusScreen from "./screens/SyncStatusScreen";
import NewLeadScreen from "./screens/NewLeadScreen";
import ProfileScreen from "./screens/ProfileScreen";

const Stack = createNativeStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator<TabParamList>();
const queryClient = new QueryClient();
const navRef = createNavigationContainerRef<RootStackParamList>();

// Open the screen a tapped notification is about. Ignored while signed out.
const openFromPush = (data: PushData) => {
  if (!navRef.isReady()) return;
  const current = navRef.getCurrentRoute()?.name;
  if (current === "Login" || current === "Consent") return;
  if (data.type === "dial" && data.leadId) navRef.navigate("LeadDetail", { id: data.leadId, dialAt: data.at || String(Date.now()) });
  else if (data.type === "lead" && data.leadId) navRef.navigate("LeadDetail", { id: data.leadId });
  else navRef.navigate("Main", { screen: "Today" }); // call tasks + follow-ups live on Today
};

// Header styling for the tab screens that show a top bar.
const tabHeader = {
  headerStyle: { backgroundColor: colors.surface },
  headerShadowVisible: false,
  headerTitleStyle: { color: colors.text, fontWeight: "700" as const, fontSize: 18 },
  // Keep header buttons (e.g. logout) off the screen edge, aligned with the content.
  headerLeftContainerStyle: { paddingLeft: 16 },
  headerRightContainerStyle: { paddingRight: 16 },
};

function MainTabs() {
  return (
    <Tab.Navigator tabBar={(props) => <TabBar {...props} />} screenOptions={tabHeader}>
      <Tab.Screen name="Today" component={TodayScreen} options={{ headerShown: false }} />
      <Tab.Screen name="Leads" component={LeadListScreen} options={{ title: "My leads" }} />
      <Tab.Screen name="Calls" component={RecentCallsScreen} options={{ title: "Recent calls" }} />
      <Tab.Screen name="Sync" component={SyncStatusScreen} options={{ title: "Sync status" }} />
    </Tab.Navigator>
  );
}

export default function App() {
  const [ready, setReady] = useState(false);
  const [initialRoute, setInitialRoute] = useState<keyof RootStackParamList>("Login");

  useEffect(() => {
    (async () => {
      // Ask for every permission up front, before sign-in, so capture,
      // calling, notifications and location all work from the first call.
      await requestAllPermissions();
      const token = await getToken();
      if (!token) {
        setInitialRoute("Login");
        setReady(true);
        return;
      }
      try {
        const { hasConsent } = await ensureDeviceRegistered();
        if (hasConsent) await startCapture();
        setInitialRoute(hasConsent ? "Main" : "Consent");
      } catch {
        // Network/registration hiccup — let them into the app; consent is
        // re-checked before any recording upload server-side anyway.
        setInitialRoute("Main");
      }
      setReady(true);
    })();
  }, []);

  // Push: refresh lists when one arrives, open the right screen when tapped.
  useEffect(() => {
    const received = Notifications.addNotificationReceivedListener((n) => {
      queryClient.invalidateQueries({ queryKey: ["tasks"] });
      queryClient.invalidateQueries({ queryKey: ["leads"] });
      // App open: a web "Call" request dials straight away. In the background Android
      // won't start a call, so the notification waits for a tap (handled below).
      if (pushData(n).type === "dial") openFromPush(pushData(n));
    });
    const tapped = Notifications.addNotificationResponseReceivedListener((r) => openFromPush(pushData(r.notification)));
    return () => {
      received.remove();
      tapped.remove();
    };
  }, []);

  // App opened by tapping a notification while it was closed.
  const onNavReady = () => {
    const last = Notifications.getLastNotificationResponse();
    if (last) openFromPush(pushData(last.notification));
  };

  const theme = {
    ...DefaultTheme,
    colors: { ...DefaultTheme.colors, background: colors.bg, primary: colors.brand },
  };

  if (!ready) {
    return (
      <SafeAreaProvider>
        <Loader />
      </SafeAreaProvider>
    );
  }

  return (
    <SafeAreaProvider>
      <StatusBar barStyle="dark-content" />
      <QueryClientProvider client={queryClient}>
        <NavigationContainer theme={theme} ref={navRef} onReady={onNavReady}>
          <Stack.Navigator initialRouteName={initialRoute} screenOptions={navTheme}>
            <Stack.Screen name="Login" component={LoginScreen} options={{ headerShown: false }} />
            <Stack.Screen name="Consent" component={ConsentScreen} options={{ headerShown: false }} />
            <Stack.Screen name="Main" component={MainTabs} options={{ headerShown: false }} />
            <Stack.Screen name="LeadDetail" component={LeadDetailScreen} options={{ title: "Lead", headerBackTitle: "Back" }} />
            <Stack.Screen name="NewLead" component={NewLeadScreen} options={{ title: "New lead", presentation: "modal" }} />
            <Stack.Screen name="Profile" component={ProfileScreen} options={{ title: "Profile", headerBackTitle: "Back" }} />
          </Stack.Navigator>
        </NavigationContainer>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}
