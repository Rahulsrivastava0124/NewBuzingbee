import { useEffect, useState } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Divider from "@mui/material/Divider";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Switch from "@mui/material/Switch";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { MessageCircle, Save, Send } from "lucide-react";
import { settingsAPI } from "../../services/api";
import { useFeedback } from "../../components/Feedback";
import { LoadingState } from "../../components/common";

// One row per WhatsApp message the server sends: on/off switch and its authkey.io template WID
function MessageRow({ message, busy, onSave, onTest }) {
  const [wid, setWid] = useState(message.wid);
  const changed = wid.trim() !== message.wid;
  const valid = /^\d{0,12}$/.test(wid.trim());

  const status = !message.enabled
    ? { label: "Off", color: "default" }
    : message.activeWid
      ? { label: `Sending with ${message.activeWid}`, color: "success" }
      : { label: "No template", color: "warning" };

  return (
    <Box sx={{ py: 2.5 }}>
      <Stack direction={{ xs: "column", sm: "row" }} spacing={2} sx={{ alignItems: { sm: "flex-start" } }}>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Stack direction="row" spacing={1} sx={{ alignItems: "center", flexWrap: "wrap" }} useFlexGap>
            <Typography sx={{ fontWeight: 600 }}>{message.label}</Typography>
            <Chip size="small" label={status.label} color={status.color} variant={message.enabled ? "filled" : "outlined"} />
          </Stack>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            {message.description}
          </Typography>
          <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 0.5 }}>
            Template variables: {message.variables}
          </Typography>
        </Box>
        <Stack direction="row" spacing={1} sx={{ alignItems: "flex-start", flexShrink: 0 }}>
          <TextField
            size="small"
            label="WID"
            value={wid}
            onChange={(e) => setWid(e.target.value.replace(/\s/g, ""))}
            placeholder={message.defaultWid || "Not set"}
            error={!valid}
            helperText={!valid ? "Numbers only" : message.defaultWid ? `Empty uses ${message.defaultWid}` : "Empty: none"}
            slotProps={{ htmlInput: { inputMode: "numeric", "aria-label": `WID for ${message.label}` } }}
            sx={{ width: 150 }}
          />
          <Button
            variant="outlined"
            startIcon={<Send size={16} />}
            disabled={!valid || !(wid.trim() || message.wid || message.defaultWid) || busy}
            onClick={() => onTest(message, wid.trim())}
            sx={{ height: 40, whiteSpace: "nowrap" }}
          >
            Test send
          </Button>
          <Button
            variant="outlined"
            startIcon={<Save size={16} />}
            disabled={!changed || !valid || busy}
            onClick={() => onSave(message, { wid: wid.trim() }, `${message.label}: WID saved`)}
            sx={{ height: 40 }}
          >
            Save
          </Button>
          <Switch
            checked={message.enabled}
            disabled={busy}
            onChange={(e) =>
              onSave(message, { enabled: e.target.checked }, `${message.label} ${e.target.checked ? "on" : "off"}`)
            }
            slotProps={{ input: { "aria-label": `Send ${message.label}` } }}
            sx={{ mt: 0.25 }}
          />
        </Stack>
      </Stack>
    </Box>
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

  return (
    <Paper sx={{ p: { xs: 2.5, sm: 3 } }}>
      <Stack direction="row" spacing={1.5} sx={{ alignItems: "center", mb: 1 }}>
        <MessageCircle size={22} />
        <Typography variant="h6">WhatsApp messages</Typography>
      </Stack>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        Turn each message on or off, and set the approved authkey.io template it uses (its WID, from the WhatsApp
        Template List). The template's variables must match the list shown.
      </Typography>
      {!data.apiKeySet && (
        <Alert severity="warning" sx={{ mb: 2 }}>
          No authkey.io API key on the server (AUTHKEY_API_KEY), so no WhatsApp message is sent.
        </Alert>
      )}
      <TextField
        size="small"
        label="Send tests to"
        value={testPhone}
        onChange={(e) => setTestPhone(e.target.value)}
        placeholder="Your own number"
        helperText="Empty: the number on your profile. Tests use sample values and a sample PDF."
        slotProps={{ htmlInput: { inputMode: "tel" } }}
        sx={{ width: { xs: "100%", sm: 360 }, mb: 1 }}
      />
      {data.messages.map((m, i) => (
        <Box key={m.key}>
          {i > 0 && <Divider />}
          {/* keyed on the saved WID so the field resets after a save */}
          <MessageRow key={m.wid} message={m} busy={saving === m.key} onSave={save} onTest={test} />
        </Box>
      ))}
    </Paper>
  );
}
