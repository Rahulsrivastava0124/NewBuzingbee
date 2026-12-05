import React, { useState } from "react";
import { Alert, ScrollView, StyleSheet, KeyboardAvoidingView, Platform } from "react-native";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { RootProps } from "../navigation";
import { createLead } from "../api/mobile";
import { ApiError } from "../api/client";
import { Card, Input, Button } from "../components/ui";
import { colors, spacing } from "../theme";

type Props = RootProps<"NewLead">;

export default function NewLeadScreen({ navigation }: Props) {
  const qc = useQueryClient();
  const [businessName, setBusinessName] = useState("");
  const [contactPerson, setContactPerson] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});

  const mutation = useMutation({
    mutationFn: () => createLead({ businessName, contactPerson, phone, email }),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ["leads"] });
      navigation.replace("LeadDetail", { id: res.lead._id });
    },
    onError: (e: any) => {
      if (e instanceof ApiError && e.fields) setErrors(e.fields);
      else Alert.alert("Could not create lead", e?.message || "Try again");
    },
  });

  const submit = () => {
    setErrors({});
    if (!businessName.trim()) {
      setErrors({ businessName: "Business name is required" });
      return;
    }
    mutation.mutate();
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      style={{ flex: 1, backgroundColor: colors.bg }}
    >
      <ScrollView contentContainerStyle={styles.wrap} keyboardShouldPersistTaps="handled">
        <Card style={styles.card}>
          <Input
            label="Business name"
            placeholder="Acme Traders"
            value={businessName}
            onChangeText={setBusinessName}
            error={errors.businessName}
            autoCapitalize="words"
            autoFocus
          />
          <Input
            label="Contact person"
            placeholder="Full name"
            value={contactPerson}
            onChangeText={setContactPerson}
            autoCapitalize="words"
          />
          <Input
            label="Phone"
            placeholder="98765 43210"
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
            error={errors.phone}
          />
          <Input
            label="Email"
            placeholder="name@company.com"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            error={errors.email}
          />
        </Card>
        <Button
          label="Create lead"
          icon="user-plus"
          onPress={submit}
          loading={mutation.isPending}
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  wrap: { padding: spacing.lg, gap: spacing.lg },
  card: { gap: spacing.lg },
});
