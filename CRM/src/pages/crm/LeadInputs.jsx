import Box from "@mui/material/Box";
import Checkbox from "@mui/material/Checkbox";
import Chip from "@mui/material/Chip";
import ListItemText from "@mui/material/ListItemText";
import MenuItem from "@mui/material/MenuItem";
import TextField from "../../components/TextField";
import DateField from "../../components/DateField";
import { toInputDate } from "../../utils/format";
import { INTEREST_LEVELS, TEMPERATURES } from "./labels";
import { useLeadOptions } from "./useLeadOptions";

// One of the company's own fields, matching its type
export function CustomInput({ field, value, onChange }) {
  const same = { label: field.label, required: field.required };
  if (field.type === "date") return <DateField {...same} value={value ? toInputDate(value) : ""} onChange={(e) => onChange(e.target.value)} />;
  if (field.type === "dropdown") {
    return (
      <TextField select {...same} value={value ?? ""} onChange={(e) => onChange(e.target.value)}>
        {!field.required && <MenuItem value="">—</MenuItem>}
        {/* one the lead has stays, even after it was taken off the list */}
        {[...new Set([...field.options, value].filter(Boolean))].map((o) => (
          <MenuItem key={o} value={o}>
            {o}
          </MenuItem>
        ))}
      </TextField>
    );
  }
  const type = { number: "number", email: "email", phone: "tel", url: "url" }[field.type] || "text";
  return <TextField {...same} type={type} slotProps={{ htmlInput: { step: type === "number" ? "any" : undefined } }} value={value ?? ""} onChange={(e) => onChange(e.target.value)} />;
}

// One of the fields every lead comes with, under the company's name for it and asked for if they
// ask for it; nothing where they took it away. form, set(key)(event): the form (leadFormData.js)
export function LeadInput({ name, form, set, ...rest }) {
  const { sources, industries, products, lists, stageOf, builtin, shows } = useLeadOptions();
  const key = name === "budget" ? "budgetAmount" : name;
  const value = form[key];
  if (!shows(name, value)) return null;
  const { label, required } = builtin(name);
  const same = { label, required, value, onChange: set(key), ...rest };

  if (name === "meetingAt" || name === "nextFollowUpAt") return <DateField {...same} time={name === "meetingAt"} />;
  if (name === "budget" || name === "proposalValue") {
    return <TextField {...same} label={`${label} (₹)`} type="number" slotProps={{ htmlInput: { min: 0, step: "any" } }} />;
  }
  if (name === "services") {
    return (
      <TextField
        select
        {...same}
        slotProps={{
          select: {
            multiple: true,
            renderValue: (selected) => (
              <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.5 }}>
                {selected.map((v) => (
                  <Chip key={v} size="small" label={products[v] || v} />
                ))}
              </Box>
            ),
          },
        }}
      >
        {/* retired products can't be picked, but stay on the leads that have them */}
        {lists.products
          .filter((p) => !p.archived || value.includes(p.value))
          .map((p) => (
            <MenuItem key={p.value} value={p.value}>
              <Checkbox size="small" checked={value.includes(p.value)} sx={{ py: 0 }} />
              <ListItemText primary={p.label} />
            </MenuItem>
          ))}
      </TextField>
    );
  }
  const items = {
    source: sources,
    temperature: TEMPERATURES,
    stage: Object.fromEntries(lists.stages.map((s) => [s.value, s.label])),
    interest: INTEREST_LEVELS,
    // one typed before the list existed (or imported) stays, even if not listed
    industry: value && !industries[value] ? { [value]: value, ...industries } : industries,
  }[name];
  if (items) {
    return (
      <TextField select {...same} value={name === "stage" ? stageOf(value) : value}>
        {(name === "industry" || name === "interest") && !required && <MenuItem value="">—</MenuItem>}
        {Object.entries(items).map(([v, l]) => (
          <MenuItem key={v} value={v}>
            {l}
          </MenuItem>
        ))}
      </TextField>
    );
  }
  return <TextField {...same} type={{ email: "email", phone: "tel" }[name] || "text"} placeholder={name === "phone" ? "+91 98765 43210" : undefined} />;
}
