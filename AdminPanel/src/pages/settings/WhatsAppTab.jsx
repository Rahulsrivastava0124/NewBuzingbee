import { useEffect, useState } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Switch from "@mui/material/Switch";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { Save, Send } from "lucide-react";
import { settingsAPI } from "../../services/api";
import { useFeedback } from "../../components/Feedback";
import { LoadingState, WhatsAppIcon } from "../../components/common";

const GROUPS = [
  { title: "Verification codes", keys: ["enquiryOtp", "loginOtp"] },
  { title: "Alerts and reminders", keys: ["leadAlert", "overdue"] },
  { title: "Invoices and receipts", keys: ["invoice", "receipt"] },
];

// "918585891883" -> "+91 85858 91883"
const showNumber = (n) => (/^91\d{10}$/.test(n) ? `+91 ${n.slice(2, 7)} ${n.slice(7)}` : `+${n}`);

// One card per WhatsApp message the server sends: on/off switch, its authkey.io template WID and
// the number that template sends from (a note: authkey.io picks the number from the template)
function MessageCard({ message, busy, onSave, onTest }) {
  const [wid, setWid] = useState(message.wid);
  const [sender, setSender] = useState(message.sender || "");
  const widChanged = wid.trim() !== message.wid;
  const senderChanged = sender.trim() !== (message.sender || "");
  const changed = widChanged || senderChanged;
  const valid = /^\d{0,12}$/.test(wid.trim());
  const digits = sender.replace(/\D/g, "").length;
  const senderValid = !sender.trim() || (/^\+?[\d\s-]+$/.test(sender.trim()) && digits >= 10 && digits <= 15);

  const status = !message.enabled
    ? { label: "Off", color: "default" }
    : message.activeWid
      ? { label: "Active", color: "success" }
      : { label: "Needs a WID", color: "warning" };

  return (
    <Paper
      component="form"
      aria-label={message.label}
      onSubmit={(e) => {
        e.preventDefault();
        if (changed && valid && senderValid && !busy) {
          onSave(message, { wid: wid.trim(), sender: sender.trim() }, `${message.label}: saved`);
        }
      }}
      sx={{ p: 2.5, display: "flex", flexDirection: "column", gap: 2 }}
    >
      <Stack direction="row" spacing={2} sx={{ alignItems: "flex-start", justifyContent: "space-between" }}>
        <Box sx={{ minWidth: 0 }}>
          <Stack direction="row" spacing={1} useFlexGap sx={{ alignItems: "center", flexWrap: "wrap" }}>
            <Typography component="h3" sx={{ fontWeight: 600 }}>
              {message.label}
            </Typography>
            <Chip size="small" label={status.label} color={status.color} />
          </Stack>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            {message.description}
          </Typography>
        </Box>
        <Switch
          checked={message.enabled}
          disabled={busy}
          onChange={(e) =>
            onSave(message, { enabled: e.target.checked }, `${message.label} ${e.target.checked ? "on" : "off"}`)
          }
          slotProps={{ input: { "aria-label": `Send ${message.label}` } }}
          sx={{ mt: -0.75, mr: -1, flexShrink: 0 }}
        />
      </Stack>

      <Typography variant="caption" color="text.secondary" sx={{ px: 1.25, py: 0.75, borderRadius: 0.75, bgcolor: "background.default" }}>
        Template variables: {message.variables}
      </Typography>

      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "2fr 3fr" }, gap: 1.5, mt: "auto" }}>
        <TextField
          label="Template WID"
          value={wid}
          onChange={(e) => setWid(e.target.value.replace(/\s/g, ""))}
          placeholder={message.defaultWid || "57645"}
          error={!valid}
          helperText={!valid ? "Numbers only" : message.defaultWid ? `Default: ${message.defaultWid}` : "No default"}
          slotProps={{
            inputLabel: { shrink: true },
            htmlInput: { inputMode: "numeric", "aria-label": `WID for ${message.label}` },
          }}
        />
        <TextField
          label="Sends from (WhatsApp number)"
          value={sender}
          onChange={(e) => setSender(e.target.value)}
          placeholder="Not added"
          error={!senderValid}
          helperText={
            !senderValid
              ? "10-15 digits, with country code"
              : widChanged && !senderChanged && sender
                ? "Is this the new WID's number?"
                : sender && !senderChanged
                  ? showNumber(message.sender)
                  : "Include country code"
          }
          slotProps={{
            inputLabel: { shrink: true },
            htmlInput: { inputMode: "tel", "aria-label": `WhatsApp number for ${message.label}` },
          }}
        />
      </Box>

      <Stack direction="row" spacing={1} sx={{ justifyContent: "flex-end" }}>
        <Button
          variant="outlined"
          startIcon={<Send />}
          disabled={!valid || !(wid.trim() || message.defaultWid) || busy}
          onClick={() => onTest(message, wid.trim())}
        >
          Send test
        </Button>
        <Button type="submit" variant="contained" startIcon={<Save />} disabled={!changed || !valid || !senderValid || busy}>
          Save
        </Button>
      </Stack>
    </Paper>
  );
}

export default function WhatsAppTab() {
  const { notify } = useFeedback();
  const [data, setData] = useState(null);
  const [saving, setSaving] = useState("");
  // number test messages go to; empty = the signed-in super admin's own
  const [testPhone, setTestPhone] = useState("");

  useEffect(() => {
    settingsAPI
      .getWhatsApp()
      .then(setData)
      .catch((err) => notify(err.message || "Could not load WhatsApp settings", "error"));
  }, [notify]);

  const save = async (message, change, done) => {
    setSaving(message.key);
    try {
      setData(await settingsAPI.saveWhatsApp({ [message.key]: change }));
      notify(done, "success");
    } catch (err) {
      notify(err.message || "Could not save", "error");
    } finally {
      setSaving("");
    }
  };

  const test = async (message, wid) => {
    setSaving(message.key);
    try {
      const sent = await settingsAPI.testWhatsApp({ key: message.key, wid, phone: testPhone.trim() || undefined });
      notify(`Test sent to ${sent.phone} with ${sent.wid}`, "success");
    } catch (err) {
      notify(err.message || "Test not sent", "error");
    } finally {
      setSaving("");
    }
  };

  if (!data) return <LoadingState text="Loading WhatsApp settings..." />;

  // a message the server adds later still shows, under "Other"
  const grouped = GROUPS.flatMap((g) => g.keys);
  const groups = [...GROUPS, { title: "Other", keys: data.messages.map((m) => m.key).filter((k) => !grouped.includes(k)) }]
    .map((g) => ({ ...g, messages: data.messages.filter((m) => g.keys.includes(m.key)) }))
    .filter((g) => g.messages.length);
  const active = data.messages.filter((m) => m.activeWid).length;

  return (
    <Stack spacing={3}>
      <Paper sx={{ p: 2.5 }}>
        <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", lg: "minmax(0, 1fr) 300px" }, gap: 2.5, alignItems: "start" }}>
          <Stack direction="row" spacing={2} sx={{ alignItems: "flex-start" }}>
            <Box sx={{ width: 48, height: 48, flexShrink: 0, borderRadius: 1, display: "grid", placeItems: "center", bgcolor: "#25d366", color: "#fff" }}>
              <WhatsAppIcon size={28} />
            </Box>
            <Box sx={{ minWidth: 0 }}>
              <Stack direction="row" spacing={1} useFlexGap sx={{ alignItems: "center", flexWrap: "wrap" }}>
                <Typography variant="h6" component="h2">
                  WhatsApp messages
                </Typography>
                {data.apiKeySet && <Chip size="small" color="success" label={`${active} of ${data.messages.length} active`} />}
              </Stack>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                The sending number comes from the authkey.io template. To change it, get the template approved on the new
                number, then save that template&apos;s WID and number here.
              </Typography>
            </Box>
          </Stack>
          <TextField
            label="Send tests to"
            value={testPhone}
            onChange={(e) => setTestPhone(e.target.value)}
            placeholder="Your own number"
            helperText="Leave empty to use the number on your profile"
            slotProps={{ inputLabel: { shrink: true }, htmlInput: { inputMode: "tel" } }}
          />
        </Box>
        {!data.apiKeySet && (
          <Alert severity="warning" sx={{ mt: 2 }}>
            No authkey.io API key on the server (AUTHKEY_API_KEY), so no WhatsApp message is sent.
          </Alert>
        )}
      </Paper>

      {groups.map((g) => (
        <Box key={g.title} component="section">
          <Typography variant="subtitle1" component="h2" sx={{ mb: 1.25 }}>
            {g.title}
          </Typography>
          <Box sx={{ display: "grid", gridTemplateColumns: { xs: "minmax(0, 1fr)", lg: "repeat(2, minmax(0, 1fr))" }, gap: 2 }}>
            {g.messages.map((m) => (
              // keyed on the saved values so the fields reset after a save
              <MessageCard
                key={`${m.key}|${m.wid}|${m.sender || ""}`}
                message={m}
                busy={saving === m.key}
                onSave={save}
                onTest={test}
              />
            ))}
          </Box>
        </Box>
      ))}
    </Stack>
  );
}
