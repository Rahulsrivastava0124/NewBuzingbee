import { useState } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Checkbox from "@mui/material/Checkbox";
import Chip from "@mui/material/Chip";
import MenuItem from "@mui/material/MenuItem";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { Plus } from "lucide-react";
import { useFeedback } from "../../components/Feedback";
import { Panel } from "../../components/parts";
import { crmAPI } from "../../services/api";
import Blanks from "./Blanks";
import Bubble from "./Bubble";
import { sampleOf } from "./fills";
import { fill, LANGUAGE } from "./words";

// to start from, when they have no template yet
const READY = {
  name: "enquiry_received",
  body: "Hi {{1}}, thank you for your enquiry. We have received it, and our team will call you soon.",
  examples: ["Asha"],
};

// The message every new lead gets by itself: which template, for which leads, and what goes in its blanks
export default function AutoMessage({ templates, sources, welcome, ready, onMake, onDone }) {
  const { notify } = useFeedback();
  const [form, setForm] = useState({ templateId: welcome.templateId, sources: welcome.sources, fills: welcome.fills });
  const [fields, setFields] = useState({});
  const [busy, setBusy] = useState(false);
  const checking = templates.some((t) => t.status === "PENDING");
  const usable = templates.filter((t) => !t.cannotSend);
  const template = usable.find((t) => t.id === form.templateId);
  const put = (change) => {
    setForm({ ...form, ...change });
    setFields({});
  };

  const save = async (on) => {
    setBusy(true);
    try {
      await crmAPI.saveWelcome({ ...form, on });
      notify(on ? "New leads get this message now" : "Turned off", "success");
      await onDone();
    } catch (e) {
      setFields(e.data?.fields || {});
      if (!e.data?.fields) notify(e.message, "error");
    }
    setBusy(false);
  };

  return (
    <Panel
      title="Message new leads automatically"
      hint="It goes the moment a lead is added, once to each number. Leads imported from a file don't get it."
      action={<Chip size="small" color={welcome.on ? "success" : "default"} label={welcome.on ? "On" : "Off"} />}
    >
      {welcome.problem && <Alert severity="warning" sx={{ mb: 2 }}>{`The last one was not sent. ${welcome.problem}`}</Alert>}
      {!usable.length && !welcome.on ? (
        <Stack spacing={1.5} sx={{ alignItems: "flex-start" }}>
          <Typography sx={{ fontSize: 14.5 }}>
            {checking ? "Meta is checking your template. Once it is approved, choose it here." : "You need a template Meta has approved. Start with this one and change the words if you like."}
          </Typography>
          {!checking && (
            <Box sx={{ width: "100%", maxWidth: 352 }}>
              <Bubble body={fill(READY.body, { 1: READY.examples[0] })} />
            </Box>
          )}
          {!checking && onMake && (
            <Button variant="contained" startIcon={<Plus />} onClick={() => onMake(READY)}>
              Use this message
            </Button>
          )}
        </Stack>
      ) : (
        <Box
          component="form"
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            save(true);
          }}
          sx={{ display: "grid", gridTemplateColumns: { xs: "minmax(0, 1fr)", md: "minmax(0, 560px) minmax(0, 352px)" }, columnGap: 3, rowGap: 2.5, alignItems: "start" }}
        >
          <Stack spacing={2.5}>
            <TextField
              select
              label="Template"
              required
              value={template ? form.templateId : ""}
              onChange={(e) => put({ templateId: e.target.value, fills: [] })}
              error={Boolean(fields.templateId)}
              helperText={fields.templateId || (welcome.on && !template ? "The one you chose can't be sent now. Choose another" : undefined)}
            >
              {usable.map((t) => (
                <MenuItem key={t.id} value={t.id}>
                  {`${t.name} (${LANGUAGE[t.language] || t.language})`}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              select
              label="Leads from"
              required
              value={form.sources.filter((v) => sources.some((s) => s.value === v))}
              onChange={(e) => put({ sources: e.target.value })}
              error={Boolean(fields.sources)}
              helperText={fields.sources || "Only people who asked you for something. If others complain, Meta can stop your number"}
              slotProps={{ select: { multiple: true, renderValue: (picked) => picked.map((v) => sources.find((s) => s.value === v)?.label).join(", ") } }}
            >
              {sources.map((s) => (
                <MenuItem key={s.value} value={s.value} sx={{ py: 0 }}>
                  <Checkbox size="small" checked={form.sources.includes(s.value)} sx={{ ml: -1 }} />
                  {s.label}
                </MenuItem>
              ))}
            </TextField>
            {template && <Blanks template={template} fills={form.fills} fields={fields} onChange={(fills) => put({ fills })} />}
            <Stack direction="row" sx={{ gap: 1.5 }}>
              <Button type="submit" variant="contained" disabled={busy || !ready}>
                {welcome.on ? "Save" : "Turn on"}
              </Button>
              {welcome.on && (
                <Button variant="outlined" onClick={() => save(false)} disabled={busy}>
                  Turn off
                </Button>
              )}
            </Stack>
          </Stack>
          {template && <Bubble header={fill(template.header, sampleOf(template, form.fills, "header"))} body={fill(template.body, sampleOf(template, form.fills, "body"))} footer={template.footer} buttons={template.buttons} />}
        </Box>
      )}
    </Panel>
  );
}
