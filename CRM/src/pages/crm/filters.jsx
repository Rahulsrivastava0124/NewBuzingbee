import MenuItem from "@mui/material/MenuItem";
import TextField from "../../components/TextField";

// The row of filters on Leads and Reports

// Only an icon; its name shows on hover
export const ICON_BUTTON = { flex: "none", minWidth: 0, width: 40, height: 40, p: 0, borderColor: "divider", color: "text.primary" };
export const names = (people) => Object.fromEntries(people.map((u) => [u._id, u.username]));
// `width`: what its name and arrow need on a small laptop. `all`: the choice that filters nothing, null for none
export const filterSelect = (label, value, onChange, labels, width = 125, all = "All") => (
  <TextField
    select
    size="small"
    fullWidth={false}
    label={label}
    value={labels[value] ? value : ""}
    onChange={(e) => onChange(e.target.value)}
    sx={{ flex: { xs: "1 1 calc(50% - 6px)", sm: `1 1 ${width}px` }, maxWidth: { sm: 160 } }}
  >
    {all && <MenuItem value="">{all}</MenuItem>}
    {Object.entries(labels).map(([v, l]) => (
      <MenuItem key={v} value={v}>
        {l}
      </MenuItem>
    ))}
  </TextField>
);
