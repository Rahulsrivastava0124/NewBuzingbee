import { useEffect, useState } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Checkbox from "@mui/material/Checkbox";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import MenuItem from "@mui/material/MenuItem";
import Stack from "@mui/material/Stack";
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import Typography from "@mui/material/Typography";
import useMediaQuery from "@mui/material/useMediaQuery";
import { Send, Users } from "lucide-react";
import TextField from "../../components/TextField";
import DateField from "../../components/DateField";
import { useFeedback } from "../../components/Feedback";
import { crmAPI } from "../../services/api";
import useMay from "../../utils/useMay";
import { toInputDateTime } from "../crm/labels";
import { useLeadOptions } from "../crm/useLeadOptions";
import Blanks from "../whatsapp/Blanks";
import { blanksOf, fillFor, sampleOf } from "../whatsapp/fills";
import Bubble from "../whatsapp/Bubble";
import { fill, LANGUAGE } from "../whatsapp/words";
import { leftText, peopleText } from "./words";

const ADDED = { 0: "Any time", 7: "In the last 7 days", 30: "In the last 30 days", 90: "In the last 90 days", 180: "In the last 6 months", 365: "In the last year" };
const EMPTY = { stages: [], sources: [], products: [], days: 0 };

// Any of a list; nothing chosen is all of them
function PickMany({ label, value, items, onChange }) {
  const known = value.filter((v) => items.some((i) => i.value === v));
  return (
    <TextField
      select
      label={label}
      value={known}
      onChange={(e) => onChange(e.target.value)}
      slotProps={{
        inputLabel: { shrink: true },
        select: { multiple: true, displayEmpty: true, renderValue: (picked) => picked.map((v) => items.find((i) => i.value === v).label).join(", ") || "All" },
      }}
    >
      {items.map((i) => (
        <MenuItem key={i.value} value={i.value} sx={{ py: 0 }}>
          <Checkbox size="small" checked={known.includes(i.value)} sx={{ ml: -1 }} />
          {i.label}
        </MenuItem>
      ))}
    </TextField>
  );
}

// Who the message goes to, counted as they choose, and who is left out and why
function Reach({ found }) {
  if (!found) return <Typography color="text.secondary" sx={{ fontSize: 14 }}>Counting...</Typography>;
  if (found.error) return <Alert severity="error">{found.error}</Alert>;
  const left = leftText(found.left);
  return (
    <Stack direction="row" sx={{ gap: 1.5, p: 1.5, borderRadius: 1, bgcolor: "action.hover", "& svg": { flex: "none", mt: 0.25 } }}>
      <Users size={18} aria-hidden />
      <Box>
        <Typography sx={{ fontSize: 14.5, fontWeight: 500 }}>{`${peopleText(found.people)} will get it`}</Typography>
        {left.length > 0 && <Typography color="text.secondary" sx={{ fontSize: 13.5 }}>{`Left out: ${left.join(", ")}.`}</Typography>}
        {found.left.noYes > 0 && <Typography color="text.secondary" sx={{ fontSize: 13.5 }}>When someone says yes, open their lead and fill in WhatsApp offers.</Typography>}
      </Box>
    </Stack>
  );
}

// A new campaign, or one that hasn't started yet. start: what it begins with; with an `id` it is that one
export default function CampaignDialog({ start, onClose, onDone }) {
  const { notify, confirm } = useFeedback();
  const may = useMay();
  const { lists } = useLeadOptions();
  const small = useMediaQuery((t) => t.breakpoints.down("sm"));
  const [form, setForm] = useState({
    name: start.name || "",
    templateId: start.template?.id || "",
    audience: { ...EMPTY, ...start.audience },
    fills: start.fills || [],
    when: start.sendAt ? "later" : "now",
    sendAt: start.sendAt ? toInputDateTime(start.sendAt) : "",
  });
  const [templates, setTemplates] = useState(null);
  const [found, setFound] = useState(null);
  const [fields, setFields] = useState({});
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState("");
  const [test, setTest] = useState(null); // the number to try it on, once asked for

  useEffect(() => {
    crmAPI.templates().then((r) => setTemplates(r.templates.filter((t) => t.main && !t.cannotSendAlone)), (e) => (setTemplates([]), setProblem(e.message)));
  }, []);
  const { audience } = form;
  useEffect(() => {
    let latest = true;
    crmAPI.countCampaign(audience).then((r) => latest && setFound(r), (e) => latest && setFound({ error: e.message }));
    return () => {
      latest = false;
    };
  }, [audience]);

  const template = templates?.find((t) => t.id === form.templateId);
  const filled = Boolean(template) && blanksOf(template).every(([part, name]) => fillFor(form.fills, part, name).from && fillFor(form.fills, part, name).text.trim());
  const full = form.name.trim() && filled && found?.people > 0 && (form.when === "now" || form.sendAt);
  const put = (change) => {
    setForm({ ...form, ...change });
    setFields({});
    setProblem("");
  };
  const choose = (change) => put({ audience: { ...audience, ...change } });
  const wrong = (key) => ({ error: Boolean(fields[key]), helperText: fields[key] });
  const failed = (e) => {
    setFields(e.data?.fields || {});
    setProblem(e.message);
  };

  const save = async (when) => {
    if (when === "now" && !(await confirm({ title: `Send to ${peopleText(found?.people || 0)}?`, message: "It starts now, and a message that has gone can't be taken back. Meta charges you for each one.", confirmLabel: "Send now", destructive: false }))) return;
    setBusy(when);
    try {
      const { waits } = await crmAPI.saveCampaign(start.id, { ...form, when, sendAt: when === "later" && form.sendAt ? new Date(form.sendAt).toISOString() : null });
      notify({ draft: "Draft saved", later: "Campaign scheduled", now: waits ? "It starts at 9 am. Offers don't go at night" : "Sending started" }[when], "success");
      onDone();
    } catch (e) {
      failed(e);
      setBusy("");
    }
  };
  const tryIt = async () => {
    setBusy("test");
    try {
      await crmAPI.sendWhatsApp({ templateId: template.id, phone: test, header: sampleOf(template, form.fills, "header"), body: sampleOf(template, form.fills, "body") });
      notify("Test sent", "success");
      setTest(null);
    } catch (e) {
      setProblem(e.message);
    }
    setBusy("");
  };

  return (
    <Dialog
      open
      fullScreen={small}
      onClose={busy ? undefined : onClose}
      maxWidth="md"
      slotProps={{
        paper: {
          component: "form",
          noValidate: true,
          onSubmit: (e) => {
            e.preventDefault();
            save(form.when);
          },
        },
      }}
    >
      <DialogTitle>{start.id ? "Edit campaign" : "New campaign"}</DialogTitle>
      <DialogContent>
        <Box sx={{ pt: 1, display: "grid", gridTemplateColumns: { xs: "minmax(0, 1fr)", md: "minmax(0, 1fr) 320px" }, gap: 3, alignItems: "start" }}>
          <Stack spacing={2.5}>
            <TextField label="Campaign name" required autoFocus={!small} value={form.name} onChange={(e) => put({ name: e.target.value })} {...wrong("name")} slotProps={{ htmlInput: { maxLength: 80 } }} />
            <TextField
              select
              label="Template"
              required
              value={template ? form.templateId : ""}
              onChange={(e) => put({ templateId: e.target.value, fills: [] })}
              disabled={!templates}
              error={Boolean(fields.templateId) || templates?.length === 0}
              helperText={fields.templateId || (templates && !templates.length ? "No approved template yet. Make one in Templates first" : undefined)}
            >
              {(templates || []).map((t) => (
                <MenuItem key={t.id} value={t.id}>
                  {`${t.name} (${LANGUAGE[t.language] || t.language})`}
                </MenuItem>
              ))}
            </TextField>
            {template && <Blanks template={template} fills={form.fills} fields={fields} onChange={(fills) => put({ fills })} />}

            <Box sx={{ display: "grid", gridTemplateColumns: { xs: "minmax(0, 1fr)", sm: "repeat(2, minmax(0, 1fr))" }, gap: 2 }}>
              <PickMany label="Lead stage" value={audience.stages} items={lists.stages} onChange={(stages) => choose({ stages })} />
              <PickMany label="Came from" value={audience.sources} items={lists.sources} onChange={(sources) => choose({ sources })} />
              <PickMany label="Product" value={audience.products} items={lists.products.filter((p) => !p.archived || audience.products.includes(p.value))} onChange={(products) => choose({ products })} />
              <TextField select label="Lead added" value={audience.days} onChange={(e) => choose({ days: Number(e.target.value) })}>
                {Object.entries(ADDED).map(([days, label]) => (
                  <MenuItem key={days} value={Number(days)}>
                    {label}
                  </MenuItem>
                ))}
              </TextField>
            </Box>
            <Reach found={found} />

            <Stack direction={{ xs: "column", sm: "row" }} sx={{ gap: 1.5, alignItems: { sm: "flex-start" } }}>
              <ToggleButtonGroup exclusive value={form.when} onChange={(_, when) => when && put({ when })} aria-label="When to send" sx={{ flex: "none" }}>
                <ToggleButton value="now">Send now</ToggleButton>
                <ToggleButton value="later">Pick a time</ToggleButton>
              </ToggleButtonGroup>
              {form.when === "later" && <DateField time label="Day and time" required disablePast value={form.sendAt} onChange={(e) => put({ sendAt: e.target.value })} error={fields.sendAt} helperText="From 9 am to 8 pm" />}
            </Stack>
          </Stack>

          <Stack spacing={1.5}>
            <Bubble
              media={template?.media}
              header={template && fill(template.header, sampleOf(template, form.fills, "header"))}
              body={template && fill(template.body, sampleOf(template, form.fills, "body"))}
              footer={template?.footer}
              buttons={template?.buttons}
              cards={template?.cards}
            />
            {template && may("messages.create") &&
              (test === null ? (
                <Button variant="outlined" startIcon={<Send />} onClick={() => setTest("")} disabled={!filled}>
                  Try it on my number
                </Button>
              ) : (
                <Stack direction="row" sx={{ gap: 1 }}>
                  <TextField label="Your mobile number" type="tel" autoFocus value={test} onChange={(e) => setTest(e.target.value)} />
                  <Button variant="outlined" onClick={tryIt} disabled={!test.trim() || Boolean(busy)}>
                    {busy === "test" ? "Sending..." : "Send"}
                  </Button>
                </Stack>
              ))}
          </Stack>
        </Box>
        {problem && <Alert severity="error" sx={{ mt: 2 }}>{problem}</Alert>}
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5 }}>
        <Button color="inherit" onClick={onClose} disabled={Boolean(busy)}>
          Cancel
        </Button>
        <Button variant="outlined" onClick={() => save("draft")} disabled={Boolean(busy) || !form.name.trim()}>
          {busy === "draft" ? "Saving..." : "Save draft"}
        </Button>
        <Button type="submit" variant="contained" disabled={Boolean(busy) || !full}>
          {form.when === "now" ? "Send" : "Schedule"}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
