// Shared call flow: place a call; when the user comes back to the app, sync the
// phone's call log so the server logs the call on the lead by itself (result,
// duration, recording) and closes any task to call them. Nothing to fill in.
// Reused by the list, the lead detail and Today.
import { useEffect, useRef } from "react";
import { AppState } from "react-native";
import { useQueryClient } from "@tanstack/react-query";
import { placeCall } from "./call";
import { BBCapture } from "./capture/BBCapture";

type CallTarget = { id: string; label: string; phone: string };

export function useCallFlow() {
  const qc = useQueryClient();
  const pending = useRef<CallTarget | null>(null);

  useEffect(() => {
    const sub = AppState.addEventListener("change", async (state) => {
      const target = pending.current;
      if (state !== "active" || !target) return;
      pending.current = null;
      try {
        await BBCapture.syncNow();
      } catch {
        // Offline: the background sync sends it later.
      }
      for (const key of [["leads"], ["tasks"], ["calls"], ["my-stats"], ["lead", target.id], ["lead-calls", target.id]]) {
        qc.invalidateQueries({ queryKey: key });
      }
    });
    return () => sub.remove();
  }, [qc]);

  const call = async (target: CallTarget) => {
    if (!target.phone) return;
    pending.current = target;
    await placeCall(target.phone);
  };

  return { call };
}
