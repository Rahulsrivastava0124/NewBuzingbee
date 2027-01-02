import { useState } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Checkbox from "@mui/material/Checkbox";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import MenuItem from "@mui/material/MenuItem";
import Typography from "@mui/material/Typography";
import { Trash2 } from "lucide-react";
import { useFeedback } from "../../components/Feedback";
import TextField from "../../components/TextField";
import { TEMPERATURES } from "./labels";
import { ARROW_DATES, ARROW_WHENS, arrowStages, arrowTest } from "./pipelineStages";
import { useLeadOptions } from "./useLeadOptions";

// Make an arrow of your own, or change it: a name, and which leads it shows
export default function ArrowDialog({ arrow, leads, onSave, onDelete, onClose }) {
  const { lists, stageOf } = useLeadOptions();
  const { confirm } = useFeedback();
  const [form, setForm] = useState({ label: "", date: "", when: "today", temperature: "", ...arrow, stage: arrowStages(arrow).filter((v) => lists.stages.some((s) => s.value === v)) });
  const picks = form.date || form.stage.length || form.temperature;
  const n = picks ? leads.filter(arrowTest({ ...form, own: true }, stageOf)).length : 0;
  const pick = (key, label, choices, any) => (
    <TextField select fullWidth label={label} value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} slotProps={{ inputLabel: { shrink: true }, select: { displayEmpty: true } }}>
      {any && <MenuItem value="">{any}</MenuItem>}
      {choices.map(([value, text]) => (
        <MenuItem key={value} value={value}>
          {text}
        </MenuItem>
      ))}
    </TextField>
  );
  const remove = async () => {
    if (await confirm({ title: `Delete ${arrow.label}?`, message: "Only this arrow goes. Its leads stay as they are.", confirmLabel: "Delete" })) onDelete();
  };
  const submit = (e) => {
    e.preventDefault();
    const { label, date, when, stage, temperature } = form;
    onSave({ value: arrow.value || `own:${Date.now().toString(36)}`, label: label.trim(), date, when, stage, temperature });
  };
  return (
    <Dialog open onClose={onClose} maxWidth="xs" fullWidth slotProps={{ paper: { component: "form", onSubmit: submit } }}>
      <DialogTitle>{arrow.value ? "Edit arrow" : "Create your own arrow"}</DialogTitle>
      <DialogContent sx={{ pt: "8px !important" }}>
        <Box sx={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 2 }}>
          <TextField
            autoFocus
            required
            fullWidth
            label="Name"
            placeholder="Hot leads this week"
            value={form.label}
            onChange={(e) => setForm({ ...form, label: e.target.value })}
            sx={{ gridColumn: "1 / -1" }}
            slotProps={{ inputLabel: { shrink: true, required: false }, htmlInput: { maxLength: 30 } }}
          />
          {pick("date", "Date", Object.entries(ARROW_DATES).map(([v, d]) => [v, d.label]), "Any date")}
          {form.date ? pick("when", "When", Object.entries(ARROW_WHENS)) : <span />}
          <TextField
            select
            fullWidth
            label="Stage"
            value={form.stage}
            // "Any stage" is none of them
            onChange={(e) => setForm({ ...form, stage: e.target.value.includes("") ? [] : e.target.value })}
            slotProps={{
              inputLabel: { shrink: true },
              select: { multiple: true, displayEmpty: true, renderValue: (picked) => lists.stages.filter((s) => picked.includes(s.value)).map((s) => s.label).join(", ") || "Any stage" },
            }}
          >
            {[{ value: "", label: "Any stage" }, ...lists.stages].map((s) => (
              <MenuItem key={s.value} value={s.value} sx={{ py: 0 }}>
                <Checkbox size="small" checked={s.value ? form.stage.includes(s.value) : !form.stage.length} disableRipple tabIndex={-1} sx={{ ml: -1 }} />
                {s.label}
              </MenuItem>
            ))}
          </TextField>
          {pick("temperature", "Temperature", Object.entries(TEMPERATURES), "Any")}
        </Box>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
          {picks ? `Shows ${n} ${n === 1 ? "lead" : "leads"} now. Only you see this arrow.` : "Choose a date, stages or a temperature."}
        </Typography>
      </DialogContent>
      <DialogActions>
        {arrow.value && (
          <Button color="error" startIcon={<Trash2 size={16} />} onClick={remove} sx={{ mr: "auto" }}>
            Delete
          </Button>
        )}
        <Button onClick={onClose}>Cancel</Button>
        <Button type="submit" variant="contained" disabled={!form.label.trim() || !picks}>
          {arrow.value ? "Save" : "Create"}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
