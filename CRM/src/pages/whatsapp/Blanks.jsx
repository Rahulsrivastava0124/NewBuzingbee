import MenuItem from "@mui/material/MenuItem";
import Stack from "@mui/material/Stack";
import TextField from "../../components/TextField";
import { blanksOf, fillFor, FROM } from "./fills";

// What goes in each blank of a template: something of the lead (and the words for when it has none),
// or the same words for everyone. fills: [{ part, name, from, text }]
export default function Blanks({ template, fills, fields, onChange }) {
  const set = (part, name, change) => onChange([...fills.filter((f) => f.part !== part || f.name !== name), { ...fillFor(fills, part, name), ...change }]);
  return blanksOf(template).map(([part, name]) => {
    const f = fillFor(fills, part, name);
    const wrong = fields[`${part}.${name}`];
    return (
      <Stack key={part + name} direction={{ xs: "column", sm: "row" }} sx={{ gap: 1.5 }}>
        <TextField
          select
          label={`In {{${name}}}${part === "header" ? " of the heading" : ""}`}
          required
          value={f.from}
          onChange={(e) => set(part, name, { from: e.target.value })}
          error={Boolean(wrong && !f.from)}
          helperText={f.from ? undefined : wrong}
        >
          {Object.entries(FROM).map(([key, label]) => (
            <MenuItem key={key} value={key}>
              {label}
            </MenuItem>
          ))}
        </TextField>
        {f.from && (
          <TextField
            label={f.from === "text" ? "Words" : "If the lead has none, write"}
            required
            value={f.text}
            onChange={(e) => set(part, name, { text: e.target.value })}
            error={Boolean(wrong)}
            helperText={wrong}
            slotProps={{ htmlInput: { maxLength: 200 } }}
          />
        )}
      </Stack>
    );
  });
}
