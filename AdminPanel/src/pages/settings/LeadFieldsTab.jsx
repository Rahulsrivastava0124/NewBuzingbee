import { useState } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Collapse from "@mui/material/Collapse";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import IconButton from "@mui/material/IconButton";
import MenuItem from "@mui/material/MenuItem";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import { Calendar, ChevronDown, ChevronRight, Eye, EyeOff, Hash, Link, List, Mail, Pencil, Phone, Plus, Search, Trash2, Type } from "lucide-react";
import { LoadingState } from "../../components/common";
import { MoveButtons, SaveBar, leadCount, move, useCrmLists } from "./crmShared";

const TYPES = {
  text: ["Text", Type, { fg: "#475569", bg: "#f1f5f9" }],
  number: ["Number", Hash, { fg: "#b45309", bg: "#fef3c7" }],
  date: ["Date", Calendar, { fg: "#0369a1", bg: "#e0f2fe" }],
  dropdown: ["Dropdown", List, { fg: "#7c3aed", bg: "#ede9fe" }],
  email: ["Email", Mail, { fg: "#1d4ed8", bg: "#dbeafe" }],
  phone: ["Phone", Phone, { fg: "#047857", bg: "#d1fae5" }],
  url: ["Link", Link, { fg: "#be185d", bg: "#fce7f3" }],
};
// Built-in lead fields: always there, listed so the full set is visible in one place
const SYSTEM = [
  ["Business name", "text", "Required on every lead"],
  ["Contact person", "text"],
  ["Phone", "phone"],
  ["Email", "email"],
  ["Lead source", "dropdown", "Options in CRM lists"],
  ["Industry", "dropdown", "Options in CRM lists"],
  ["Required services", "dropdown", "Options in Products"],
  ["Temperature", "dropdown"],
  ["Stage", "dropdown", "Options in Lead stages"],
  ["Budget", "number"],
  ["Proposal value", "number"],
  ["Next follow-up", "date"],
  ["Meeting", "date"],
  ["Next action", "text"],
  ["Current marketing", "text"],
  ["Main problem", "text"],
  ["Decision maker", "text"],
  ["Interest", "dropdown"],
];

function TypeIcon({ type }) {
  const [, Icon, tone] = TYPES[type] || TYPES.text;
  return (
    <Box sx={{ width: 30, height: 30, borderRadius: 1, display: "grid", placeItems: "center", bgcolor: tone.bg, color: tone.fg, flexShrink: 0 }}>
      <Icon size={15} />
    </Box>
  );
}
function TypeTag({ type }) {
  const [label, , tone] = TYPES[type] || TYPES.text;
  return (
    <Box component="span" sx={{ px: 0.75, py: 0.25, borderRadius: 1, fontSize: 11, fontWeight: 600, letterSpacing: 0.4, textTransform: "uppercase", color: tone.fg, bgcolor: tone.bg }}>
      {label}
    </Box>
  );
}
const Badge = ({ children }) => (
  <Box component="span" sx={{ ml: 1, px: 0.75, border: 1, borderColor: "divider", borderRadius: 1, fontSize: 10, fontWeight: 600, letterSpacing: 0.4, color: "text.secondary" }}>
    {children}
  </Box>
);

// Create or edit one field. The type can't change once the field exists.
function FieldDialog({ field, onClose, onSave }) {
  const isNew = !field.value || field.value.startsWith("tmp-");
  const [label, setLabel] = useState(field.label || "");
  const [type, setType] = useState(field.type || "text");
  const [options, setOptions] = useState((field.options || []).join("\n"));
  const choices = options.split("\n").map((o) => o.trim()).filter(Boolean);
  const ok = label.trim() && (type !== "dropdown" || choices.length);
  return (
    <Dialog open onClose={onClose} maxWidth="xs" fullWidth>
      <Box
        component="form"
        onSubmit={(e) => {
          e.preventDefault();
          if (ok) onSave({ ...field, label: label.trim(), type, options: type === "dropdown" ? choices : [] });
        }}
      >
        <DialogTitle>{isNew ? "Create lead field" : `Edit ${field.label}`}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 1 }}>
            <TextField label="Field name" required autoFocus value={label} onChange={(e) => setLabel(e.target.value)} slotProps={{ htmlInput: { maxLength: 60 } }} />
            <TextField select label="Type" value={type} onChange={(e) => setType(e.target.value)} disabled={!isNew} helperText={isNew ? " " : "The type can't change once the field exists"}>
              {Object.entries(TYPES).map(([v, [l]]) => (
                <MenuItem key={v} value={v}>
                  {l}
                </MenuItem>
              ))}
            </TextField>
            {type === "dropdown" && (
              <TextField
                label="Options"
                required
                multiline
                minRows={3}
                value={options}
                onChange={(e) => setOptions(e.target.value)}
                helperText="One per line"
              />
            )}
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button color="inherit" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="contained" disabled={!ok}>
            {isNew ? "Create field" : "Done"}
          </Button>
        </DialogActions>
      </Box>
    </Dialog>
  );
}

function Section({ title, count, note, open, onToggle, children }) {
  return (
    <Paper sx={{ mb: 2, overflow: "hidden" }}>
      <Stack direction="row" spacing={1} onClick={onToggle} sx={{ alignItems: "center", px: 2, py: 1.5, cursor: onToggle ? "pointer" : "default" }}>
        {onToggle && (open ? <ChevronDown size={16} /> : <ChevronRight size={16} />)}
        <Typography sx={{ fontWeight: 600 }}>{title}</Typography>
        <Typography variant="body2" color="text.secondary">
          {count}
        </Typography>
        {note && (
          <Typography variant="body2" color="text.secondary" sx={{ fontStyle: "italic", ml: 1 }}>
            {note}
          </Typography>
        )}
      </Stack>
      <Collapse in={open}>{children}</Collapse>
    </Paper>
  );
}
const ROW = { alignItems: "center", px: 2, py: 1.25, borderTop: 1, borderColor: "divider" };

// Settings → Lead fields: the built-in fields, plus the admin's own fields on every lead
export default function LeadFieldsTab() {
  const { lists, set, counts, save, saving, error, dirty, reset } = useCrmLists(["fields"], (l) => Object.keys(l.custom || {}));
  const [editing, setEditing] = useState(null);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState({ system: false, hidden: false });
  if (!lists) return error ? <SaveBar error={error} /> : <LoadingState />;

  const all = lists.fields;
  const q = query.trim().toLowerCase();
  const matches = (label, key = "") => !q || label.toLowerCase().includes(q) || key.toLowerCase().includes(q);
  const active = all.filter((f) => !f.archived && matches(f.label, f.value));
  const hidden = all.filter((f) => f.archived && matches(f.label, f.value));
  const system = SYSTEM.filter(([label]) => matches(label));
  const update = (value, changes) => set("fields", all.map((f) => (f.value === value ? { ...f, ...changes } : f)));
  const moveActive = (i, by) => {
    const items = all.filter((f) => !f.archived);
    const moved = move(items, i, by);
    let k = 0;
    set(
      "fields",
      all.map((f) => (f.archived ? f : moved[k++])),
    );
  };

  const row = (f, i, list) => {
    const used = counts[f.value] || 0;
    return (
      <Stack key={f.value} direction="row" spacing={1.5} sx={ROW}>
        {!f.archived && !q && <MoveButtons index={i} count={list.length} label={f.label} onMove={(by) => moveActive(i, by)} />}
        <TypeIcon type={f.type} />
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography sx={{ fontWeight: 500 }}>{f.label}</Typography>
          <Typography variant="caption" color="text.secondary">
            {f.value.startsWith("tmp-") ? "New field" : f.value} · {leadCount(used)}
            {f.type === "dropdown" ? ` · ${f.options.join(", ")}` : ""}
          </Typography>
        </Box>
        <TypeTag type={f.type} />
        <Button size="small" color="inherit" startIcon={<Pencil size={14} />} onClick={() => setEditing(f)}>
          Edit
        </Button>
        <Button size="small" color="inherit" startIcon={f.archived ? <Eye size={14} /> : <EyeOff size={14} />} onClick={() => update(f.value, { archived: !f.archived })}>
          {f.archived ? "Show" : "Hide"}
        </Button>
        <Tooltip title={used ? "Has values on leads: hide it instead" : "Delete"}>
          <span>
            <IconButton size="small" disabled={used > 0} onClick={() => set("fields", all.filter((x) => x.value !== f.value))} aria-label={`Delete ${f.label}`}>
              <Trash2 size={15} />
            </IconButton>
          </span>
        </Tooltip>
      </Stack>
    );
  };

  return (
    <Box>
      <Paper sx={{ p: 1.5, mb: 2 }}>
        <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5} sx={{ alignItems: { sm: "center" } }}>
          <Typography variant="body2" color="text.secondary" sx={{ whiteSpace: "nowrap" }}>
            {SYSTEM.length + all.length} fields
          </Typography>
          <TextField
            size="small"
            fullWidth
            placeholder="Search by name or key"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            slotProps={{ input: { startAdornment: <Search size={16} style={{ marginRight: 8, color: "#9ca3af" }} /> }, htmlInput: { "aria-label": "Search fields" } }}
          />
          <Button variant="contained" startIcon={<Plus size={16} />} onClick={() => setEditing({ value: `tmp-${Date.now()}`, label: "", type: "text", options: [] })} sx={{ whiteSpace: "nowrap", flexShrink: 0 }}>
            Create field
          </Button>
        </Stack>
      </Paper>

      <Section title="Your fields" count={active.length} note="Shown on every lead, in this order" open>
        {active.map((f, i) => row(f, i, active))}
        {!active.length && (
          <Typography variant="body2" color="text.secondary" sx={{ ...ROW, display: "block" }}>
            {q ? "No field matches." : "No fields of your own yet. Create one to track anything the built-in fields don't cover."}
          </Typography>
        )}
      </Section>

      <Section title="Built-in fields" count={system.length} note="Always on every lead" open={open.system || Boolean(q)} onToggle={() => setOpen((o) => ({ ...o, system: !o.system }))}>
        {system.map(([label, type, note]) => (
          <Stack key={label} direction="row" spacing={1.5} sx={ROW}>
            <TypeIcon type={type} />
            <Box sx={{ flex: 1 }}>
              <Typography sx={{ fontWeight: 500 }}>
                {label}
                <Badge>SYSTEM</Badge>
              </Typography>
              {note && (
                <Typography variant="caption" color="text.secondary">
                  {note}
                </Typography>
              )}
            </Box>
            <TypeTag type={type} />
          </Stack>
        ))}
      </Section>

      <Section title="Hidden" count={hidden.length} note="Kept on leads that have them, not shown elsewhere" open={open.hidden || Boolean(q)} onToggle={() => setOpen((o) => ({ ...o, hidden: !o.hidden }))}>
        {hidden.map((f, i) => row(f, i, hidden))}
      </Section>

      <SaveBar dirty={dirty} saving={saving} error={error} onSave={save} onReset={reset} />

      {editing && (
        <FieldDialog
          field={editing}
          onClose={() => setEditing(null)}
          onSave={(f) => {
            set("fields", all.some((x) => x.value === f.value) ? all.map((x) => (x.value === f.value ? f : x)) : [...all, { ...f, archived: false }]);
            setEditing(null);
          }}
        />
      )}
    </Box>
  );
}
