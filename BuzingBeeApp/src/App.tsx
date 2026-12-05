import React, { useEffect, useState } from "react";
import { ActivityIndicator, View } from "react-native";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { getToken } from "./api/auth";
import { ensureDeviceRegistered, startCapture } from "./device";
import LoginScreen from "./screens/LoginScreen";
import ConsentScreen from "./screens/ConsentScreen";
import LeadListScreen from "./screens/LeadListScreen";
import LeadDetailScreen from "./screens/LeadDetailScreen";
import RecentCallsScreen from "./screens/RecentCallsScreen";
import SyncStatusScreen from "./screens/SyncStatusScreen";
import NewLeadScreen from "./screens/NewLeadScreen";

export type RootStackParamList = {
  Login: undefined;
  Consent: undefined;
  Leads: undefined;
  LeadDetail: { id: string };
  NewLead: undefined;
  RecentCalls: undefined;
  SyncStatus: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();
const queryClient = new QueryClient();

export default function App() {
  const [ready, setReady] = useState(false);
  const [initialRoute, setInitialRoute] = useState<keyof RootStackParamList>("Login");

  useEffect(() => {
    (async () => {
      const token = await getToken();
      if (!token) {
        setInitialRoute("Login");
        setReady(true);
        return;
      }
      try {
        const { hasConsent } = await ensureDeviceRegistered();
        if (hasConsent) await startCapture();
        setInitialRoute(hasConsent ? "Leads" : "Consent");
      } catch {
        // Network/registration hiccup — let them into the app; consent is
        // re-checked before any recording upload server-side anyway.
        setInitialRoute("Leads");
      }
      setReady(true);
    })();
  }, []);

  if (!ready) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
        <ActivityIndicator />
      </View>
    );
  }

  return (
    <QueryClientProvider client={queryClient}>
      <NavigationContainer>
        <Stack.Navigator initialRouteName={initialRoute}>
          <Stack.Screen name="Login" component={LoginScreen} options={{ headerShown: false }} />
          <Stack.Screen name="Consent" component={ConsentScreen} options={{ headerShown: false }} />
          <Stack.Screen name="Leads" component={LeadListScreen} options={{ title: "My Leads" }} />
          <Stack.Screen name="LeadDetail" component={LeadDetailScreen} options={{ title: "Lead" }} />
          <Stack.Screen name="NewLead" component={NewLeadScreen} options={{ title: "New Lead" }} />
          <Stack.Screen name="RecentCalls" component={RecentCallsScreen} options={{ title: "Recent Calls" }} />
          <Stack.Screen name="SyncStatus" component={SyncStatusScreen} options={{ title: "Sync Status" }} />
        </Stack.Navigator>
      </NavigationContainer>
    </QueryClientProvider>
  );
}
