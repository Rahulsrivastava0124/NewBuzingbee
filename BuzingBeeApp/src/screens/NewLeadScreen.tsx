import React, { useState } from "react";
import { View, Text, TextInput, Pressable, Alert, ScrollView, StyleSheet } from "react-native";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { RootStackParamList } from "../App";
import { createLead } from "../api/mobile";
import { ApiError } from "../api/client";

type Props = NativeStackScreenProps<RootStackParamList, "NewLead">;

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
      setErrors({ businessName: "Required" });
      return;
    }
    mutation.mutate();
  };

  return (
    <ScrollView contentContainerStyle={styles.wrap} keyboardShouldPersistTaps="handled">
      <Field label="Business name *" value={businessName} onChange={setBusinessName} error={errors.businessName} autoFocus />
      <Field label="Contact person" value={contactPerson} onChange={setContactPerson} />
      <Field label="Phone" value={phone} onChange={setPhone} keyboardType="phone-pad" error={errors.phone} />
      <Field label="Email" value={email} onChange={setEmail} keyboardType="email-address" error={errors.email} />
      <Pressable style={[styles.btn, mutation.isPending && styles.disabled]} onPress={submit} disabled={mutation.isPending}>
        <Text style={styles.btnText}>{mutation.isPending ? "Saving…" : "Create lead"}</Text>
      </Pressable>
    </ScrollView>
  );
}

function Field({
  label, value, onChange, error, keyboardType, autoFocus,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  error?: string;
  keyboardType?: "default" | "phone-pad" | "email-address";
  autoFocus?: boolean;
}) {
  return (
    <View>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        style={[styles.input, error && styles.inputError]}
        value={value}
        onChangeText={onChange}
        keyboardType={keyboardType}
        autoCapitalize={keyboardType === "email-address" ? "none" : "words"}
        autoFocus={autoFocus}
      />
      {error ? <Text style={styles.errorText}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { padding: 16, gap: 12 },
  label: { fontWeight: "600", marginBottom: 4, color: "#444" },
  input: { borderWidth: 1, borderColor: "#ddd", borderRadius: 10, padding: 12, fontSize: 16 },
  inputError: { borderColor: "#e5484d" },
  errorText: { color: "#e5484d", marginTop: 4 },
  btn: { backgroundColor: "#e08a2a", borderRadius: 10, padding: 16, alignItems: "center", marginTop: 12 },
  disabled: { opacity: 0.6 },
  btnText: { color: "#fff", fontWeight: "700", fontSize: 16 },
});
