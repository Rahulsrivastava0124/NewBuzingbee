import { useCallback } from "react";
import { mobileAPI } from "../../services/api";
import { useFeedback } from "../../components/Feedback";

const digits = (phone) => String(phone || "").replace(/\D/g, "");
// A phone or tablet browser can place the call itself
const canDialHere = () => typeof window !== "undefined" && window.matchMedia?.("(pointer: coarse)").matches;

// Call button: the BuzingBee app on your own phone calls the lead by itself. If it can't, a
// phone's browser opens its own dialer; a computer says why.
export default function useDialOnPhone() {
  const { notify } = useFeedback();
  return useCallback(
    async (lead, event) => {
      event?.preventDefault?.();
      event?.stopPropagation?.();
      if (!lead?.phone || lead.doNotContact) return;
      // usually under a second; say so when it takes longer
      const slow = setTimeout(notify, 1000, `Reaching your phone to call ${lead.businessName}...`, "info");
      try {
        await mobileAPI.dial(lead._id);
        notify(`Your phone is calling ${lead.businessName}`, "success");
      } catch (err) {
        if (err.status === 409 && canDialHere()) {
          window.location.href = `tel:${digits(lead.phone)}`;
          return;
        }
        notify(err.message || "Could not reach your phone", "error");
      } finally {
        clearTimeout(slow);
      }
    },
    [notify],
  );
}
