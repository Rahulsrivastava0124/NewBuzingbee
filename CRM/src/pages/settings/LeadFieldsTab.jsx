import { useState } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import MenuItem from "@mui/material/MenuItem";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import { Calendar, Eye, EyeOff, Hash, Link, List, Mail, Pencil, Phone, Plus, Trash2, Type } from "lucide-react";
import { LoadingState, SearchField } from "../../components/common";
import { Card, Row, RowButton, SaveBar, SortableRows, leadCount, useCrmLists } from "./crmShared";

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
  ["Business name", "text", "every lead needs one"],
  ["Contact person", "text"],
  ["Phone", "phone"],
  ["Email", "email"],
  ["Lead source", "dropdown", "its choices are in Sources & industries"],
  ["Industry", "dropdown", "its choices are in Sources & industries"],
  ["Required services", "dropdown", "its choices are in Products"],
  ["Temperature", "dropdown"],
  ["Stage", "dropdown", "its choices are in Lead stages"],
  ["Budget", "number"],
  ["Proposal value", "number"],
  ["Next follow-up", "date"],
  ["Meeting", "date"],
  ["Next action", "text"],
  ["Current marketing", "text"],
  ["Main problem", "text"],
  ["Decision maker", "text"],
  ["Interest level", "dropdown"],
];

function TypeIcon({ type }) {
  const [, Icon, tone] = TYPES[type] || TYPES.text;
  return (
    <Box sx={{ width: 32, height: 32, borderRadius: 1, display: "grid", placeItems: "center", bgcolor: tone.bg, color: tone.fg, flexShrink: 0 }}>
      <Icon size={15} />
    </Box>
  );
}
// Create or edit one field. The type can't change once the field exists. taken: the names in use
function FieldDialog({ field, taken, onClose, onSave }) {
  const isNew = !field.value || field.value.startsWith("tmp-");
  const [label, setLabel] = useState(field.label || "");
  const [type, setType] = useState(field.type || "text");
  const [options, setOptions] = useState((field.options || []).join("\n"));
  const choices = options.split("\n").map((o) => o.trim()).filter(Boolean);
  const twice = taken.some((t) => t.toLowerCase() === label.trim().toLowerCase());
  const ok = label.trim() && !twice && (type !== "dropdown" || choices.length);
  return (
    <Dialog open onClose={onClose} maxWidth="xs" fullWidth>
      <Box
        component="form"
        onSubmit={(e) => {
          e.preventDefault();
          if (ok) onSave({ ...field, label: label.trim(), type, options: type === "dropdown" ? choices : [] });
        }}
      >
        <DialogTitle>{isNew ? "New lead field" : `Edit ${field.label}`}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 1 }}>
            <TextField label="Field name" required autoFocus value={label} onChange={(e) => setLabel(e.target.value)} error={twice} helperText={twice ? "There is already a field with this name" : undefined} slotProps={{ htmlInput: { maxLength: 60 } }} />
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
            {isNew ? "Add field" : "Done"}
          </Button>
        </DialogActions>
      </Box>
    </Dialog>
  );
}

// CRM settings → Lead fields: the company's own fields, and the built-in ones on every lead
export default function LeadFieldsTab() {
  const { lists, set, counts, save, ...bar } = useCrmLists(["fields"]);
  const [editing, setEditing] = useState(null);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  if (!lists) return bar.error ? <SaveBar error={bar.error} /> : <LoadingState />;

  const q = query.trim().toLowerCase();
  const matches = (label) => label.toLowerCase().includes(q);
  const mine = lists.fields.filter((f) => matches(f.label));
  const system = SYSTEM.filter(([label]) => matches(label));
  const used = counts.fields || {};

  return (
    <Box>
      <Stack direction="row" spacing={1} sx={{ mb: 1.5 }}>
        <SearchField value={query} onChange={setQuery} placeholder="Search fields" sx={{ flex: 1, maxWidth: 360 }} />
        <Button variant="contained" startIcon={<Plus size={16} />} onClick={() => setEditing({ value: `tmp-${Date.now()}`, label: "", type: "text", options: [], archived: false })} sx={{ ml: "auto !important", flexShrink: 0 }}>
          New field
        </Button>
      </Stack>

      <Stack spacing={1.5}>
        <Card title="Your fields" count={mine.length} help="On every lead, in this order. A hidden one shows only on the leads that have it.">
          {mine.length ? (
            <SortableRows
              items={mine}
              fixed={Boolean(q)}
              onChange={(items) => set("fields", items)}
              row={(f) => ({
                label: f.label,
                icon: <TypeIcon type={f.type} />,
                faded: f.archived,
                note: [f.archived && "Hidden", TYPES[f.type][0], leadCount(used[f.value]), f.type === "dropdown" && f.options.join(" / ")].filter(Boolean).join(", "),
                children: (
                  <>
                    <RowButton title={`Edit ${f.label}`} onClick={() => setEditing(f)}>
                      <Pencil size={16} />
                    </RowButton>
                    <RowButton title={f.archived ? `Show ${f.label} again` : `Hide ${f.label}`} onClick={() => set("fields", lists.fields.map((x) => (x.value === f.value ? { ...x, archived: !x.archived } : x)))}>
                      {f.archived ? <Eye size={17} /> : <EyeOff size={17} />}
                    </RowButton>
                    <RowButton title={used[f.value] ? `${leadCount(used[f.value])} with this: hide it instead` : `Remove ${f.label}`} disabled={Boolean(used[f.value])} onClick={() => set("fields", lists.fields.filter((x) => x.value !== f.value))}>
                      <Trash2 size={17} />
                    </RowButton>
                  </>
                ),
              })}
            />
          ) : (
            <Row label={q ? "No field with this name" : "None yet"} note={q ? "" : "Add one for anything the built-in fields don't cover, such as a budget month or a shop size."} />
          )}
        </Card>

        <Card title="Built-in fields" count={system.length} help="Always on every lead" open={open || Boolean(q)} onToggle={() => setOpen(!open)}>
          {system.map(([label, type, note]) => (
            <Row key={label} label={label} icon={<TypeIcon type={type} />} note={[TYPES[type][0], note].filter(Boolean).join(", ")} />
          ))}
        </Card>
      </Stack>

      <SaveBar {...bar} onSave={save} onReset={bar.reset} />

      {editing && (
        <FieldDialog
          field={editing}
          taken={[...SYSTEM.map(([label]) => label), ...lists.fields.filter((f) => f.value !== editing.value).map((f) => f.label)]}
          onClose={() => setEditing(null)}
          onSave={(f) => {
            set("fields", lists.fields.some((x) => x.value === f.value) ? lists.fields.map((x) => (x.value === f.value ? f : x)) : [...lists.fields, f]);
            setEditing(null);
          }}
        />
      )}
    </Box>
  );
}
