import React, { useRef, useState } from "react";
import { Alert, ScrollView, KeyboardAvoidingView, Platform, View, Text, Pressable, TextInput, type TextInputProps } from "react-native";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { RootProps } from "../navigation";
import { createLead, listServices } from "../api/mobile";
import { ApiError } from "../api/client";
import { Button } from "../components/ui";
import { colors, tempTone } from "../theme";
import { TEMP_LABEL } from "../components/LeadRow";

type Props = RootProps<"NewLead">;
type InputRef = React.ComponentRef<typeof TextInput>;

export default function NewLeadScreen({ navigation, route }: Props) {
  const qc = useQueryClient();
  const [businessName, setBusinessName] = useState("");
  const [contactPerson, setContactPerson] = useState("");
  const [phone, setPhone] = useState(route.params?.phone ?? "");
  const [email, setEmail] = useState("");
  const [services, setServices] = useState<string[]>([]);
  const [temperature, setTemperature] = useState<"hot" | "warm" | "cold">("cold");
  const [note, setNote] = useState("");
  const allProducts = useQuery({ queryKey: ["services"], queryFn: listServices, staleTime: 60 * 60_000 }).data;
  const products = allProducts?.filter((p) => !p.archived) ?? [];
  const [errors, setErrors] = useState<Record<string, string>>({});
  const contactRef = useRef<InputRef>(null);
  const phoneRef = useRef<InputRef>(null);
  const emailRef = useRef<InputRef>(null);

  const mutation = useMutation({
    mutationFn: () =>
      createLead({ businessName, contactPerson, phone, email, services, temperature, note, callRecordId: route.params?.callRecordId }),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ["leads"] });
      qc.invalidateQueries({ queryKey: ["calls"] });
      navigation.replace("LeadDetail", { id: res.lead._id });
    },
    onError: (e: any) => {
      if (e instanceof ApiError && e.fields) setErrors(e.fields);
      else Alert.alert("Lead not added", e?.message || "Check your connection and try again.");
    },
  });

  const submit = () => {
    setErrors({});
    if (!businessName.trim() && !contactPerson.trim()) {
      setErrors({ businessName: "Enter the business or the person's name" });
      return;
    }
    mutation.mutate();
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      style={{ flex: 1, backgroundColor: colors.bg }}
    >
      <ScrollView contentContainerClassName="px-5 pb-10 pt-5" keyboardShouldPersistTaps="handled">
        {/* One panel, one field per row: reads like a form, not a stack of boxes */}
        <View className="overflow-hidden rounded-2xl bg-card">
          <Field
            label="Business name"
            placeholder="Sharma Traders"
            value={businessName}
            onChangeText={setBusinessName}
            error={errors.businessName}
            autoCapitalize="words"
            autoFocus
            returnKeyType="next"
            onSubmitEditing={() => contactRef.current?.focus()}
          />
          <Field
            ref={contactRef}
            label="Contact person"
            optional
            placeholder="Who you'll speak to"
            value={contactPerson}
            onChangeText={setContactPerson}
            autoCapitalize="words"
            returnKeyType="next"
            onSubmitEditing={() => phoneRef.current?.focus()}
          />
          <Field
            ref={phoneRef}
            label="Phone"
            optional
            placeholder="98765 43210"
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
            error={errors.phone}
            returnKeyType="next"
            onSubmitEditing={() => emailRef.current?.focus()}
          />
          <Field
            ref={emailRef}
            label="Email"
            optional
            placeholder="name@company.com"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            error={errors.email}
            returnKeyType="done"
            last
          />
        </View>

        {products.length > 0 && (
          <Choices label="Services they need">
            {products.map((p) => (
              <Choice
                key={p.value}
                label={p.label}
                on={services.includes(p.value)}
                onPress={() => setServices((cur) => (cur.includes(p.value) ? cur.filter((v) => v !== p.value) : [...cur, p.value]))}
              />
            ))}
          </Choices>
        )}

        <Choices label="How interested are they?">
          {(["hot", "warm", "cold"] as const).map((t) => (
            <Choice key={t} single label={TEMP_LABEL[t]} tone={tempTone[t]} on={temperature === t} onPress={() => setTemperature(t)} />
          ))}
        </Choices>

        <View className="mb-6 mt-4 overflow-hidden rounded-2xl bg-card">
          <Field
            label="Note"
            optional
            placeholder="What they asked for, budget, when to call"
            value={note}
            onChangeText={setNote}
            multiline
            style={{ minHeight: 64, textAlignVertical: "top" }}
            last
          />
        </View>
        <Button label="Add lead" onPress={submit} loading={mutation.isPending} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

// A question with its answers as buttons
function Choices({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View className="mt-4 rounded-2xl bg-card px-4 pb-4 pt-3">
      <Text className="mb-2.5 text-[13px] font-semibold text-muted">{label}</Text>
      <View className="flex-row flex-wrap gap-2">{children}</View>
    </View>
  );
}

function Choice({
  label,
  on,
  onPress,
  single,
  tone = { fg: colors.brandDark, bg: colors.brandTint },
}: {
  label: string;
  on: boolean;
  onPress: () => void;
  single?: boolean; // one of several, not any number
  tone?: { fg: string; bg: string };
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole={single ? "radio" : "checkbox"}
      accessibilityState={{ checked: on }}
      className="rounded-xl border px-3.5 py-2.5 active:opacity-70"
      style={{ backgroundColor: on ? tone.bg : colors.surface, borderColor: on ? tone.fg : colors.border }}
    >
      <Text className="text-[14px] font-semibold" style={{ color: on ? tone.fg : colors.text }}>
        {label}
      </Text>
    </Pressable>
  );
}

// A label over a borderless input, with a hairline between rows. An error
// turns the label red and says what to fix under the input.
const Field = React.forwardRef<
  InputRef,
  TextInputProps & { label: string; error?: string; optional?: boolean; last?: boolean }
>(function Field({ label, error, optional, last, ...props }, ref) {
  return (
    <View className={`px-4 pb-3 pt-3 ${last ? "" : "border-b border-hair"}`}>
      <Text className="text-[13px] font-semibold" style={{ color: error ? colors.danger : colors.textMuted }}>
        {label}
        {optional && <Text className="font-normal text-faint"> (optional)</Text>}
      </Text>
      <TextInput
        ref={ref}
        placeholderTextColor={colors.textFaint}
        className="py-1.5 text-[16px] text-ink"
        {...props}
      />
      {error ? (
        <Text className="text-[13px]" style={{ color: colors.danger }}>
          {error}
        </Text>
      ) : null}
    </View>
  );
});
