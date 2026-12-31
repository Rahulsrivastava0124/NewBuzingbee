import { useEffect, useState } from "react";
import { useFeedback } from "../../components/Feedback";
import { crmAPI } from "../../services/api";
import { loadMeta, openMeta } from "../../utils/metaSignup";

// Meta's window, for a first number, one more, or one to join again
export function useConnect({ signup, may, onDone }) {
  const { notify } = useFeedback();
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    if (signup && may) loadMeta(signup).then(() => setReady(true), (e) => setError(e.message));
  }, [signup, may]);

  const connect = async () => {
    setError("");
    setBusy(true);
    try {
      const got = await openMeta(signup);
      if (got) {
        const { ready: works } = await crmAPI.connectWhatsApp(got);
        if (works) notify("WhatsApp is connected", "success");
        await onDone();
      }
    } catch (e) {
      setError(e.message);
    }
    setBusy(false);
  };
  return { connect, can: Boolean(signup && may), off: !ready || busy, busy, error };
}
