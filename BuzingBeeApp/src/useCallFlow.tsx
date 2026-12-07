// Shared call flow: place a call, and when the user comes back to the app, ask
// how it went. "Connected" means it was answered (recorded automatically on the
// managed build); any other choice is the reason, logged against the lead so it
// shows up in the call history. Reused by the list and the lead detail.
import React, { useEffect, useRef, useState } from "react";
import { AppState } from "react-native";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { logOutcome } from "./api/mobile";
import { placeCall } from "./call";
import OutcomeSheet, { type CallOutcome } from "./components/OutcomeSheet";

type CallTarget = { id: string; label: string; phone: string };

export function useCallFlow() {
  const qc = useQueryClient();
  const [visible, setVisible] = useState(false);
  const pending = useRef<CallTarget | null>(null);
  const awaitingReturn = useRef(false);

  const mutation = useMutation({
    mutationFn: ({ id, outcome }: { id: string; outcome: CallOutcome }) => logOutcome(id, { outcome }),
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: ["leads"] });
      qc.invalidateQueries({ queryKey: ["tasks"] }); // the outcome closes my task for this lead
      qc.invalidateQueries({ queryKey: ["lead", vars.id] });
      qc.invalidateQueries({ queryKey: ["lead-calls", vars.id] });
    },
  });

  // When the user returns to the app after a call, surface the outcome sheet.
  useEffect(() => {
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active" && awaitingReturn.current && pending.current) {
        awaitingReturn.current = false;
        setVisible(true);
      }
    });
    return () => sub.remove();
  }, []);

  const call = async (target: CallTarget) => {
    if (!target.phone) return;
    pending.current = target;
    awaitingReturn.current = true;
    await placeCall(target.phone);
  };

  const pick = (outcome: CallOutcome) => {
    if (pending.current) mutation.mutate({ id: pending.current.id, outcome });
    setVisible(false);
    pending.current = null;
  };

  const close = () => {
    setVisible(false);
    pending.current = null;
    awaitingReturn.current = false;
  };

  const sheet = (
    <OutcomeSheet visible={visible} title={pending.current?.label ?? ""} onPick={pick} onClose={close} />
  );

  return { call, sheet };
}
