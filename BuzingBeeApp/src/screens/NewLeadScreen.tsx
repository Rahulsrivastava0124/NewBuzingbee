import React, { useRef, useState } from "react";
import { Alert, ScrollView, KeyboardAvoidingView, Platform, View, Text, TextInput, type TextInputProps } from "react-native";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { RootProps } from "../navigation";
import { createLead } from "../api/mobile";
import { ApiError } from "../api/client";
import { Button } from "../components/ui";
import { colors } from "../theme";

type Props = RootProps<"NewLead">;
type InputRef = React.ComponentRef<typeof TextInput>;

export default function NewLeadScreen({ navigation }: Props) {
  const qc = useQueryClient();
  const [businessName, setBusinessName] = useState("");
  const [contactPerson, setContactPerson] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const contactRef = useRef<InputRef>(null);
  const phoneRef = useRef<InputRef>(null);
  const emailRef = useRef<InputRef>(null);

  const mutation = useMutation({
    mutationFn: () => createLead({ businessName, contactPerson, phone, email }),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ["leads"] });
      navigation.replace("LeadDetail", { id: res.lead._id });
    },
    onError: (e: any) => {
      if (e instanceof ApiError && e.fields) setErrors(e.fields);
      else Alert.alert("Lead not added", e?.message || "Check your connection and try again.");
    },
  });

  const submit = () => {
    setErrors({});
    if (!businessName.trim()) {
      setErrors({ businessName: "Enter the business name" });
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
            onSubmitEditing={submit}
            last
          />
        </View>
        <Text className="mb-6 mt-2 px-1 text-[13px] leading-[18px] text-muted">
          Add a phone number so you can call this lead from the app.
        </Text>
        <Button label="Add lead" onPress={submit} loading={mutation.isPending} />
      </ScrollView>
    </KeyboardAvoidingView>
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
