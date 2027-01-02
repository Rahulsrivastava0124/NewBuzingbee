import { useState } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import MenuItem from "@mui/material/MenuItem";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { Calendar, Eye, EyeOff, Hash, Link, List, Mail, Pencil, Phone, Plus, Trash2, Type } from "lucide-react";
import TextField from "../../components/TextField";
import { useFeedback } from "../../components/Feedback";
import { LoadingState, SearchField } from "../../components/common";
import { Card, LockedMark, Row, RowButton, SaveBar, SortableRows, leadCount, useCrmLists } from "./crmShared";
import { splitChoices } from "../../utils/choices";

const TYPES = {
  text: ["Text", Type, { fg: "var(--slate)", bg: "var(--slate-bg)" }],
  number: ["Number", Hash, { fg: "var(--amber)", bg: "var(--amber-bg)" }],
  date: ["Date", Calendar, { fg: "var(--sky)", bg: "var(--sky-bg)" }],
  dropdown: ["Dropdown", List, { fg: "var(--violet)", bg: "var(--violet-bg)" }],
  email: ["Email", Mail, { fg: "var(--blue)", bg: "var(--blue-bg)" }],
  phone: ["Phone", Phone, { fg: "var(--green)", bg: "var(--green-bg)" }],
  url: ["Link", Link, { fg: "var(--rose)", bg: "var(--rose-bg)" }],
};
// The type of each field a lead comes with, and where its choices are.
// filled: the CRM never leaves it empty, so there is nothing to ask for
const BUILTIN = {
  businessName: { type: "text", filled: true },
  contactPerson: { type: "text" },
  phone: { type: "phone" },
  email: { type: "email" },
  source: { type: "dropdown", filled: true, note: "choices in Sources & industries" },
  industry: { type: "dropdown", note: "choices in Sources & industries" },
  services: { type: "dropdown", note: "choices in Products" },
  temperature: { type: "dropdown", filled: true },
  stage: { type: "dropdown", filled: true, note: "choices in Lead stages" },
  interest: { type: "dropdown" },
  budget: { type: "number" },
  proposalValue: { type: "number" },
  nextFollowUpAt: { type: "date", filled: true },
  meetingAt: { type: "date" },
  nextAction: { type: "text" },
  currentMarketing: { type: "text" },
  mainProblem: { type: "text" },
  decisionMaker: { type: "text" },
};
const NEEDS = { optional: "Optional", required: "Required" };
const needsItems = Object.entries(NEEDS).map(([v, l]) => (
  <MenuItem key={v} value={v} dense>
    {l}
  </MenuItem>
));

function TypeIcon({ type }) {
  const [, Icon, tone] = TYPES[type] || TYPES.text;
  return (
    <Box sx={{ width: 32, height: 32, borderRadius: 1, display: "grid", placeItems: "center", bgcolor: tone.bg, color: tone.fg, flexShrink: 0 }}>
      <Icon size={15} />
    </Box>
  );
}

// Must it be filled in? Chosen right in its line
const Needed = ({ field, filled, onChange }) => (
  <TextField
    select
    value={field.required ? "required" : "optional"}
    disabled={filled}
    title={filled ? "The CRM always fills this one in" : undefined}
    onChange={(e) => onChange({ required: e.target.value === "required" })}
    slotProps={{ select: { inputProps: { "aria-label": `Is ${field.label} required?` } } }}
    sx={{ "& .MuiSelect-select": { fontSize: 14, color: field.required ? "text.primary" : "text.secondary" } }}
  >
    {needsItems}
  </TextField>
);

// Create or edit one field. The type can't change once the field exists. taken: the names in use;
// builtin: its line of BUILTIN, on one that every lead comes with
function FieldDialog({ field, builtin, taken, onClose, onSave }) {
  const isNew = field.value.startsWith("tmp-") && !field.label;
  const fixedType = !field.value.startsWith("tmp-");
  const [label, setLabel] = useState(field.label || "");
  const [type, setType] = useState(builtin?.type || field.type || "text");
  const [required, setRequired] = useState(Boolean(field.required));
  const [options, setOptions] = useState((field.options || []).join("\n"));
  const choices = splitChoices(options);
  const twice = taken.some((t) => t.toLowerCase() === label.trim().toLowerCase());
  const ok = label.trim() && !twice && (builtin || type !== "dropdown" || choices.length);
  return (
    <Dialog open onClose={onClose} maxWidth="xs" fullWidth>
      <Box
        component="form"
        onSubmit={(e) => {
          e.preventDefault();
          if (ok) onSave({ ...field, label: label.trim(), required, ...(!builtin && { type, options: type === "dropdown" ? choices : [] }) });
        }}
      >
        <DialogTitle>{isNew ? "New lead field" : `Edit ${field.label}`}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 1 }}>
            <TextField label="Field name" required autoFocus value={label} onChange={(e) => setLabel(e.target.value)} error={twice} helperText={twice ? "There is already a field with this name" : undefined} slotProps={{ htmlInput: { maxLength: 60 } }} />
            <TextField select label="Type" value={type} onChange={(e) => setType(e.target.value)} disabled={fixedType} helperText={builtin?.note ? `Its ${builtin.note}` : fixedType ? "The type can't change once the field exists" : undefined}>
              {Object.entries(TYPES).map(([v, [l]]) => (
                <MenuItem key={v} value={v}>
                  {l}
                </MenuItem>
              ))}
            </TextField>
            {type === "dropdown" && !builtin && (
              <TextField label="Choices" required multiline minRows={3} value={options} onChange={(e) => setOptions(e.target.value)} helperText="With a comma or a new line between them" />
            )}
            <TextField
              select
              label="Required or not"
              value={required ? "required" : "optional"}
              onChange={(e) => setRequired(e.target.value === "required")}
              disabled={builtin?.filled}
              helperText={builtin?.filled ? "The CRM always fills this one in" : required ? "A new lead can't be added without it" : "It can be left empty"}
            >
              {needsItems}
            </TextField>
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

// CRM settings → Lead fields: the company's own fields, and the ones every lead comes with. Each
// can be renamed, required, hidden or taken away; what the CRM works with only the first two
export default function LeadFieldsTab() {
  const { lists, set, move, locked, counts, save, ...bar } = useCrmLists(["fields", "builtins"]);
  const { confirm } = useFeedback();
  const [editing, setEditing] = useState(null); // { list, field }
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(true);
  if (!lists) return bar.error ? <SaveBar error={bar.error} /> : <LoadingState />;

  const q = query.trim().toLowerCase();
  const matches = (f) => f.label.toLowerCase().includes(q);
  const mine = lists.fields.filter(matches);
  const builtins = lists.builtins.filter((f) => !f.removed && matches(f));
  const removed = lists.builtins.filter((f) => f.removed && matches(f));
  const change = (list, value, changes) => set(list, lists[list].map((x) => (x.value === value ? { ...x, ...changes } : x)));

  const remove = async (list, f, used) => {
    const own = list === "fields";
    const message = own
      ? `${leadCount(used)} ${used === 1 ? "has" : "have"} it. What is filled in there is deleted for good when you save. To keep it, hide the field instead.`
      : `${leadCount(used)} ${used === 1 ? "has" : "have"} it. What is filled in is kept, and comes back when you add the field again.`;
    if (used && !(await confirm({ title: `Delete ${f.label}?`, message, confirmLabel: "Delete" }))) return;
    if (!own) return change(list, f.value, { removed: true });
    if (used) move(list, f.value, "");
    set(list, lists[list].filter((x) => x.value !== f.value));
  };

  const line = (list, f) => {
    const { type, note, filled } = list === "fields" ? f : BUILTIN[f.value];
    const used = counts[list]?.[f.value] || 0;
    return {
      label: f.label,
      icon: <TypeIcon type={type} />,
      faded: f.archived,
      note: [f.archived && "Hidden", TYPES[type][0], !filled && leadCount(used), list === "fields" && type === "dropdown" ? f.options.join(" / ") : note].filter(Boolean).join(", "),
      extra: <Needed field={f} filled={filled} onChange={(changes) => change(list, f.value, changes)} />,
      children: (
        <>
          <RowButton title={`Edit ${f.label}`} onClick={() => setEditing({ list, field: f })}>
            <Pencil size={16} />
          </RowButton>
          {locked[list]?.includes(f.value) ? (
            <LockedMark wide />
          ) : (
            <>
              <RowButton title={f.archived ? `Show ${f.label} again` : `Hide ${f.label}`} onClick={() => change(list, f.value, { archived: !f.archived })}>
                {f.archived ? <Eye size={17} /> : <EyeOff size={17} />}
              </RowButton>
              <RowButton title={`Delete ${f.label}`} onClick={() => remove(list, f, used)}>
                <Trash2 size={17} />
              </RowButton>
            </>
          )}
        </>
      ),
    };
  };

  return (
    <Box>
      <Stack direction="row" spacing={1} sx={{ mb: 1.5 }}>
        <SearchField value={query} onChange={setQuery} placeholder="Search fields" sx={{ flex: 1, maxWidth: 360 }} />
        <Button variant="contained" startIcon={<Plus size={16} />} onClick={() => setEditing({ list: "fields", field: { value: `tmp-${Date.now()}`, label: "", type: "text", options: [], archived: false, required: false } })} sx={{ ml: "auto !important", flexShrink: 0 }}>
          New field
        </Button>
      </Stack>

      <Stack spacing={1.5}>
        <Card title="Your fields" count={mine.length} help="On every lead, in this order. A hidden one shows only on the leads that have it.">
          {mine.length ? (
            <SortableRows items={mine} fixed={Boolean(q)} onChange={(items) => set("fields", items)} row={(f) => line("fields", f)} />
          ) : (
            <Row label={q ? "No field with this name" : "None yet"} note={q ? "" : "Add one for anything the built-in fields don't cover, such as a budget month or a shop size."} />
          )}
        </Card>

        <Card title="Built-in fields" count={builtins.length} help="Every lead comes with these. Rename them, or take away what you don't use." open={open || Boolean(q)} onToggle={() => setOpen(!open)}>
          {builtins.map((f) => (
            <Row key={f.value} {...line("builtins", f)} />
          ))}
          {removed.length > 0 && (
            <Stack direction="row" sx={{ alignItems: "center", flexWrap: "wrap", gap: 1, px: 2, py: 1.5, borderTop: 1, borderColor: "divider" }}>
              <Typography color="text.secondary" sx={{ fontSize: 13 }}>
                Deleted, add again:
              </Typography>
              {removed.map((f) => (
                <Button key={f.value} size="small" variant="outlined" startIcon={<Plus size={14} />} onClick={() => change("builtins", f.value, { removed: false, archived: false })}>
                  {f.label}
                </Button>
              ))}
            </Stack>
          )}
        </Card>
      </Stack>

      <SaveBar {...bar} onSave={save} onReset={bar.reset} />

      {editing && (
        <FieldDialog
          field={editing.field}
          builtin={editing.list === "builtins" ? BUILTIN[editing.field.value] : undefined}
          taken={[...lists.builtins, ...lists.fields].filter((f) => f !== editing.field).map((f) => f.label)}
          onClose={() => setEditing(null)}
          onSave={(f) => {
            const { list } = editing;
            // a new one on top, under the button that made it
            set(list, lists[list].some((x) => x.value === f.value) ? lists[list].map((x) => (x.value === f.value ? f : x)) : [f, ...lists[list]]);
            setEditing(null);
          }}
        />
      )}
    </Box>
  );
}
