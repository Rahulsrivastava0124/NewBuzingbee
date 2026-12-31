import { useEffect, useState } from "react";
import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { Check } from "lucide-react";
import { useFeedback } from "../../components/Feedback";
import { IconTile, WhatsAppIcon } from "../../components/common";
import { crmAPI } from "../../services/api";
import { loadMeta, openMeta } from "../../utils/metaSignup";

const NEEDS = [
  "A Facebook account, and your business name and address",
  "The number that will send messages, with you for its code",
  "A card to add in Meta: it charges you for messages, not BuzingBee",
];

// The number isn't joined, or has to be again: Meta's window, opened from here
export default function Connect({ signup, may, lost, onDone }) {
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

  return (
    <Paper sx={{ p: { xs: 3, sm: 5 } }}>
      <Stack spacing={2.5} sx={{ maxWidth: 480, mx: "auto", alignItems: "center", textAlign: "center" }}>
        <IconTile size={56} color="success">
          <WhatsAppIcon size={28} />
        </IconTile>
        <Typography variant="h6">{lost ? "Connect WhatsApp again" : "Connect your WhatsApp number"}</Typography>
        <Typography color="textSecondary">
          {lost
            ? "Meta no longer lets the CRM use your number. Your templates and messages are safe; connect it again to go on."
            : "Send approved messages from your own number and see the replies here. A number on the WhatsApp Business app can stay on the phone too."}
        </Typography>
        {signup && may && !lost && (
          <Stack spacing={1.25} sx={{ alignSelf: "stretch", p: 2, borderRadius: 1.5, bgcolor: "action.hover", textAlign: "left" }}>
            {NEEDS.map((line) => (
              <Stack key={line} direction="row" sx={{ gap: 1.25, color: "success.main", "& svg": { mt: 0.25, flexShrink: 0 } }}>
                <Check size={18} />
                <Typography color="textPrimary" sx={{ fontSize: 14.5 }}>
                  {line}
                </Typography>
              </Stack>
            ))}
          </Stack>
        )}
        {error && (
          <Alert severity="error" sx={{ alignSelf: "stretch", textAlign: "left" }}>
            {error}
          </Alert>
        )}
        {!signup ? (
          <Alert severity="info">WhatsApp is not switched on yet. BuzingBee will tell you when it is.</Alert>
        ) : may ? (
          <Button variant="contained" size="large" startIcon={<WhatsAppIcon />} onClick={connect} disabled={!ready || busy}>
            {busy ? "Finish in Meta's window..." : "Connect WhatsApp"}
          </Button>
        ) : (
          <Alert severity="info">Ask the owner to connect the number.</Alert>
        )}
      </Stack>
    </Paper>
  );
}

// Joined, but Meta stopped at the last step: what it said, and once more
export function Finish({ account, may, onDone }) {
  const { notify } = useFeedback();
  const [pin, setPin] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await crmAPI.finishWhatsApp({ pin });
      notify("WhatsApp is connected", "success");
    } catch (err) {
      notify(err.message, "error");
    }
    await onDone();
    setBusy(false);
  };
  return (
    <Alert severity="warning" sx={{ mb: 1.5, "& .MuiAlert-message": { flex: 1 } }}>
      <Stack component="form" onSubmit={submit} direction={{ xs: "column", sm: "row" }} sx={{ gap: 1.5, alignItems: { sm: "center" }, justifyContent: "space-between" }}>
        <span>
          {account.needsPin ? "This number has a two-step PIN. Enter it to finish. You can change it in Meta's WhatsApp Manager." : `Your number can't send yet. Meta says: ${account.problem || "it is not registered"}`}
        </span>
        {may && (
          <Stack direction="row" sx={{ gap: 1, flexShrink: 0 }}>
            {account.needsPin && <TextField label="6-digit PIN" value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))} slotProps={{ htmlInput: { inputMode: "numeric", maxLength: 6, autoComplete: "off" } }} sx={{ width: 140 }} />}
            <Button type="submit" variant="contained" disabled={busy || (account.needsPin && pin.length !== 6)}>
              {busy ? "Trying..." : account.needsPin ? "Finish" : "Try again"}
            </Button>
          </Stack>
        )}
      </Stack>
    </Alert>
  );
}
