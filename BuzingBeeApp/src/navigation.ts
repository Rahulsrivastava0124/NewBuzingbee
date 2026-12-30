// Navigation shape in one place. Root stack wraps the main bottom tabs plus the
// screens that push over them (lead detail, new lead, auth, consent).
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { BottomTabScreenProps } from "@react-navigation/bottom-tabs";
import type { CompositeScreenProps, NavigatorScreenParams } from "@react-navigation/native";

export type RootStackParamList = {
  Login: undefined;
  Consent: undefined;
  Main: NavigatorScreenParams<TabParamList> | undefined; // the bottom-tab navigator
  LeadDetail: { id: string };
  // from a call in Recent calls: its number, and the call to put on the lead
  NewLead: { phone?: string; callRecordId?: string } | undefined;
  Profile: undefined;
};

export type TabParamList = {
  Today: undefined;
  Leads: undefined;
  Calls: undefined;
  Sync: undefined;
};

export type RootProps<T extends keyof RootStackParamList> = NativeStackScreenProps<RootStackParamList, T>;

// Tab screens can also navigate to root-stack screens, so compose both.
export type TabProps<T extends keyof TabParamList> = CompositeScreenProps<
  BottomTabScreenProps<TabParamList, T>,
  NativeStackScreenProps<RootStackParamList>
>;
