import { useState } from "react";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import MenuItem from "@mui/material/MenuItem";
import Popover from "@mui/material/Popover";
import TextField from "../../components/TextField";
import { LoadingState } from "../../components/common";
import { Card, OptionRows, SaveBar, useCrmLists } from "./crmShared";

const COLORS = {
  "#10b981": "Green", "#34d399": "Light green", "#0d9488": "Teal", "#22c55e": "Bright green", "#3b82f6": "Blue", "#6366f1": "Indigo", "#8b5cf6": "Violet",
  "#ec4899": "Pink", "#ef4444": "Red", "#f43f5e": "Rose", "#f97316": "Orange", "#eab308": "Yellow", "#64748b": "Grey",
};
const ACTIONS = { "": "Then nothing more", "follow-up": "Then ask when to call", meeting: "Then book a meeting" };
const GROUPS = [
  ["connected", "Connected", "The person was reached. Saved as a conversation.", "#10b981"],
  ["not-connected", "Not connected", "The person wasn't reached. Saved as a call attempt.", "#3b82f6"],
];

function ColorDot({ color, onChange, label }) {
  const [anchor, setAnchor] = useState(null);
  return (
    <>
      <ButtonBase onClick={(e) => setAnchor(e.currentTarget)} aria-label={`Colour of ${label}: ${COLORS[color] || "own"}`} aria-haspopup="dialog" sx={{ width: 32, height: 32, borderRadius: 1, flexShrink: 0, "&:hover, &.Mui-focusVisible": { bgcolor: "action.hover" } }}>
        <Box component="span" sx={{ width: 18, height: 18, borderRadius: "50%", bgcolor: color }} />
      </ButtonBase>
      <Popover open={Boolean(anchor)} anchorEl={anchor} onClose={() => setAnchor(null)} slotProps={{ paper: { sx: { p: 1.25 } } }}>
        <Box sx={{ display: "grid", gridTemplateColumns: "repeat(7, 28px)", gap: 0.75 }}>
          {Object.entries(COLORS).map(([c, name]) => (
            <ButtonBase
              key={c}
              aria-label={name}
              aria-pressed={c === color}
              onClick={() => {
                onChange(c);
                setAnchor(null);
              }}
              sx={{ width: 28, height: 28, borderRadius: "50%", bgcolor: c, boxShadow: c === color ? `0 0 0 2px var(--mui-palette-background-paper), 0 0 0 4px ${c}` : "none", "&.Mui-focusVisible": { outline: "2px solid", outlineOffset: 2 } }}
            />
          ))}
        </Box>
      </Popover>
    </>
  );
}

// CRM settings → Call outcomes: what a caller picks after each call, split into calls that
// reached the person and calls that didn't. A hidden one can't be picked.
export default function CallOutcomesTab() {
  const { lists, set, save, ...bar } = useCrmLists(["callOutcomes"]);
  if (!lists) return bar.error ? <SaveBar error={bar.error} /> : <LoadingState />;
  const of = (group) => lists.callOutcomes.filter((o) => o.group === group);
  return (
    <Box>
      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "minmax(0, 1fr)", lg: "repeat(2, minmax(0, 1fr))" }, gap: 1.5, alignItems: "start" }}>
        {GROUPS.map(([group, title, help, color]) => (
          <Card key={group} title={title} count={of(group).length} help={help}>
            <OptionRows
              items={of(group)}
              onChange={(items) => set("callOutcomes", GROUPS.flatMap(([g]) => (g === group ? items : of(g))))}
              add="Add an outcome"
              fresh={{ group, color, action: "", archived: false }}
              canHide
              icon={(o) => <ColorDot color={o.color} label={o.label} onChange={(c) => set("callOutcomes", lists.callOutcomes.map((x) => (x.value === o.value ? { ...x, color: c } : x)))} />}
              extra={(o, update) => (
                <TextField select value={o.action || ""} onChange={(e) => update({ action: e.target.value })} slotProps={{ select: { displayEmpty: true, inputProps: { "aria-label": `What comes after ${o.label}` } } }} sx={{ "& .MuiSelect-select": { fontSize: 14, color: o.action ? "text.primary" : "text.secondary" } }}>
                  {Object.entries(ACTIONS).map(([v, l]) => (
                    <MenuItem key={v} value={v} dense>
                      {l}
                    </MenuItem>
                  ))}
                </TextField>
              )}
            />
          </Card>
        ))}
      </Box>
      <SaveBar {...bar} onSave={save} onReset={bar.reset} />
    </Box>
  );
}
