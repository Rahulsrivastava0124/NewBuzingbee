import { useCallback } from "react";
import { mobileAPI } from "../../services/api";
import { useFeedback } from "../../components/Feedback";

const digits = (phone) => String(phone || "").replace(/\D/g, "");
// A phone or tablet browser can place the call itself
const canDialHere = () => typeof window !== "undefined" && window.matchMedia?.("(pointer: coarse)").matches;

// Call button: rings the lead from the BuzingBee app on your own phone (the server
// pushes "call this lead" to it). With no phone signed in to the app, a phone's
// browser falls back to its own dialer; a computer says what to do.
export default function useDialOnPhone() {
  const { notify } = useFeedback();
  return useCallback(
    async (lead, event) => {
      event?.preventDefault?.();
      event?.stopPropagation?.();
      if (!lead?.phone || lead.doNotContact) return;
      try {
        await mobileAPI.dial(lead._id);
        notify(`Calling ${lead.businessName} on your phone`, "success");
      } catch (err) {
        if ((err.status === 409 || err.status === 503) && canDialHere()) {
          window.location.href = `tel:${digits(lead.phone)}`;
          return;
        }
        notify(err.message || "Could not reach your phone", "error");
      }
    },
    [notify],
  );
}
