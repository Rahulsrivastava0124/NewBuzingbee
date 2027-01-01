import { useState } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Checkbox from "@mui/material/Checkbox";
import Chip from "@mui/material/Chip";
import MenuItem from "@mui/material/MenuItem";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { Plus } from "lucide-react";
import TextField from "../../components/TextField";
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
  category: "UTILITY",
  body: "Hi {{1}}, thank you for your enquiry. We have received it, and our team will call you soon.",
  examples: ["Asha"],
};

// the two messages that go by themselves
const KINDS = {
  welcome: {
    title: "Message new leads automatically",
    hint: "It goes the moment a lead is added, once to each number. Leads imported from a file don't get it.",
    saved: "New leads get this message now",
    save: (body) => crmAPI.saveWelcome(body),
    ready: READY,
  },
  followUp: {
    title: "Message on the follow-up day",
    hint: "It goes at a lead's follow-up time, between 9 am and 8 pm, once a day at most. Follow-ups the CRM set by itself count too. Closed leads and people who wrote STOP don't get it.",
    saved: "Leads get this message at their follow-up time now",
    save: (body) => crmAPI.saveFollowUp(body),
    utility: true, // offers have their own rules, in Campaigns
    ready: { name: "follow_up_reminder", category: "UTILITY", body: "Hi {{1}}, this is about your enquiry with us. Our team will call you today.", examples: ["Asha"] },
  },
};

// A message leads get by itself: which template, for a new lead also which leads, and what goes in its blanks
export default function AutoMessage({ which, templates, sources, setting, ready, onMake, onDone }) {
  const kind = KINDS[which];
  const everyNew = which === "welcome";
  const { notify } = useFeedback();
  const [form, setForm] = useState({ templateId: setting.templateId, sources: setting.sources || [], fills: setting.fills });
  const [fields, setFields] = useState({});
  const [busy, setBusy] = useState(false);
  const checking = templates.some((t) => t.status === "PENDING");
  const usable = templates.filter((t) => !t.cannotSendAlone && (!kind.utility || t.category === "UTILITY"));
  const template = usable.find((t) => t.id === form.templateId);
  const put = (change) => {
    setForm({ ...form, ...change });
    setFields({});
  };

  const save = async (on) => {
    setBusy(true);
    try {
      await kind.save({ ...form, on });
      notify(on ? kind.saved : "Turned off", "success");
      await onDone();
    } catch (e) {
      setFields(e.data?.fields || {});
      if (!e.data?.fields) notify(e.message, "error");
    }
    setBusy(false);
  };

  return (
    <Panel
      title={kind.title}
      hint={kind.hint}
      action={<Chip size="small" color={setting.on ? "success" : "default"} label={setting.on ? "On" : "Off"} />}
    >
      {setting.problem && <Alert severity="warning" sx={{ mb: 2 }}>{`The last one was not sent. ${setting.problem}`}</Alert>}
      {!usable.length && !setting.on ? (
        <Stack spacing={1.5} sx={{ alignItems: "flex-start" }}>
          <Typography sx={{ fontSize: 14.5 }}>
            {checking ? "Meta is checking your template. Once it is approved, choose it here." : `You need ${kind.utility ? "a Utility" : "a"} template Meta has approved. Start with this one and change the words if you like.`}
          </Typography>
          {!checking && (
            <Box sx={{ width: "100%", maxWidth: 352 }}>
              <Bubble body={fill(kind.ready.body, { 1: kind.ready.examples[0] })} />
            </Box>
          )}
          {!checking && onMake && (
            <Button variant="contained" startIcon={<Plus />} onClick={() => onMake(kind.ready)}>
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
              error={Boolean(fields.templateId) || (setting.on && !template)}
              helperText={fields.templateId || (setting.on && !template ? "The one you chose can't be sent now. Choose another" : undefined)}
            >
              {usable.map((t) => (
                <MenuItem key={t.id} value={t.id}>
                  {`${t.name} (${LANGUAGE[t.language] || t.language})`}
                </MenuItem>
              ))}
            </TextField>
            {everyNew && (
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
            )}
            {template && <Blanks template={template} fills={form.fills} fields={fields} onChange={(fills) => put({ fills })} />}
            <Stack direction="row" sx={{ gap: 1.5 }}>
              <Button type="submit" variant="contained" disabled={busy || !ready}>
                {setting.on ? "Save" : "Turn on"}
              </Button>
              {setting.on && (
                <Button variant="outlined" onClick={() => save(false)} disabled={busy}>
                  Turn off
                </Button>
              )}
            </Stack>
          </Stack>
          {template && <Bubble media={template.media} header={fill(template.header, sampleOf(template, form.fills, "header"))} body={fill(template.body, sampleOf(template, form.fills, "body"))} footer={template.footer} buttons={template.buttons} cards={template.cards} />}
        </Box>
      )}
    </Panel>
  );
}
