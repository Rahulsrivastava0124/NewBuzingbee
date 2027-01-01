import { useState } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import MenuItem from "@mui/material/MenuItem";
import Typography from "@mui/material/Typography";
import TextField from "../../components/TextField";
import { TEMPERATURES } from "./labels";
import { ARROW_DATES, ARROW_WHENS, arrowTest } from "./pipelineStages";
import { useLeadOptions } from "./useLeadOptions";

// Make an arrow of your own, or change it: a name, and which leads it shows
export default function ArrowDialog({ arrow, leads, onSave, onDelete, onClose }) {
  const { lists, stageOf } = useLeadOptions();
  const [form, setForm] = useState({ label: "", date: "", when: "today", stage: "", temperature: "", ...arrow });
  const picks = form.date || form.stage || form.temperature;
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
          {pick("stage", "Stage", lists.stages.map((s) => [s.value, s.label]), "Any stage")}
          {pick("temperature", "Temperature", Object.entries(TEMPERATURES), "Any")}
        </Box>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
          {picks ? `Shows ${n} ${n === 1 ? "lead" : "leads"} now. Only you see this arrow.` : "Choose a date, a stage or a temperature."}
        </Typography>
      </DialogContent>
      <DialogActions>
        {arrow.value && (
          <Button color="error" onClick={onDelete} sx={{ mr: "auto" }}>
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
