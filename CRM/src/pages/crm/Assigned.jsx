import Box from "@mui/material/Box";
import Checkbox from "@mui/material/Checkbox";
import ListItemText from "@mui/material/ListItemText";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import { Plus, UserPlus } from "lucide-react";
import { byKind, peopleOf } from "./people";

const round = (size) => ({ width: size, height: size, borderRadius: "50%", display: "grid", placeItems: "center", flexShrink: 0 });
const initials = (name) => name.trim().split(/\s+/).slice(0, 2).map((w) => w[0].toUpperCase()).join("");

export const PersonIcon = ({ name, second, size = 28 }) => (
  <Tooltip title={name}>
    <Box
      component="span"
      role="img"
      aria-label={name}
      sx={{ ...round(size), bgcolor: second ? "var(--all-leads)" : "primary.main", color: second ? "#fff" : "primary.contrastText", fontSize: size * 0.4, fontWeight: 500 }}
    >
      {initials(name)}
    </Box>
  </Tooltip>
);
// The empty place for one: nobody yet, or a plus for one more
export const EmptyIcon = ({ title, more, size = 28 }) => (
  <Tooltip title={title}>
    <Box component="span" role="img" aria-label={title} sx={{ ...round(size), border: "1.5px dashed var(--line-strong)", color: "text.secondary" }}>
      {more ? <Plus size={size / 2} /> : <UserPlus size={size / 2} />}
    </Box>
  </Tooltip>
);

// Who works a lead, as round icons: one or two. The name comes up on each.
// canAdd: with one person, a plus beside them for the second
export function PersonIcons({ lead, size = 28, canAdd }) {
  const people = peopleOf(lead);
  const adding = canAdd && people.length === 1;
  return (
    <Box component="span" sx={{ display: "inline-flex", gap: 0.5, flexShrink: 0 }}>
      {people.map((p, i) => (
        <PersonIcon key={p._id} name={p.username} second={i > 0} size={size} />
      ))}
      {(adding || !people.length) && <EmptyIcon title={adding ? "Add a second person" : "Not assigned"} more={adding} size={size} />}
    </Box>
  );
}

// Give a lead to one person or two: tick and untick, saved at once. The first is the main one, the
// lead counts for them in the reports. onAssign(lead, { owner, partner }, what was done)
export function AssignMenu({ anchor, onClose, lead, owners = [], busy, onAssign }) {
  const people = peopleOf(lead);
  const has = (u) => people.some((p) => p._id === u._id);
  const pick = (u) => {
    const next = has(u) ? people.filter((p) => p._id !== u._id) : [...people, u];
    const done = has(u) ? `${u.username} taken off ${lead.businessName}` : `${lead.businessName} given to ${next.map((p) => p.username).join(" and ")}`;
    onAssign(lead, { owner: next[0]._id, partner: next[1]?._id || "" }, done);
  };
  // someone who can't take leads any more still has this one: they can be taken off it
  const list = [...owners, ...people.filter((p) => !owners.some((u) => u._id === p._id))];
  return (
    <Menu anchorEl={anchor} open={Boolean(anchor)} onClose={onClose} slotProps={{ paper: { sx: { minWidth: 220 } } }}>
      <Typography role="presentation" sx={{ px: 2, pt: 0.5, pb: 0.5, fontSize: 12.5, fontWeight: 500, color: "text.secondary" }}>
        {people.length > 1 ? "Untick one to choose another" : "Choose one or two people"}
      </Typography>
      {byKind(list, (u) => {
        const on = has(u);
        const only = on && people.length === 1; // a lead is never left with nobody
        return (
          <MenuItem
            dense
            key={u._id}
            role="menuitemcheckbox"
            aria-checked={on}
            disabled={busy || only || (!on && people.length > 1)}
            onClick={() => pick(u)}
            sx={on ? { "&.Mui-disabled": { opacity: 1 } } : undefined}
          >
            <Checkbox size="small" checked={on} disableRipple tabIndex={-1} sx={{ p: 0, mr: 1.25 }} />
            <ListItemText primary={u.username} />
            {people.length > 1 && u._id === people[0]._id && (
              <Typography component="span" sx={{ ml: 2, fontSize: 12.5, color: "text.secondary" }}>
                Main
              </Typography>
            )}
          </MenuItem>
        );
      })}
      {!list.length && <MenuItem disabled>No one to assign</MenuItem>}
    </Menu>
  );
}
