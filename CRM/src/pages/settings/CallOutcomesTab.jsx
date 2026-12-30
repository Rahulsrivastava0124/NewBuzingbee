import { useState } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import ButtonBase from "@mui/material/ButtonBase";
import IconButton from "@mui/material/IconButton";
import InputBase from "@mui/material/InputBase";
import MenuItem from "@mui/material/MenuItem";
import Popover from "@mui/material/Popover";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import { Archive, ArchiveRestore, Plus, Trash2 } from "lucide-react";
import { LoadingState } from "../../components/common";
import { Card, MoveButtons, SaveBar, move, useCrmLists } from "./crmShared";

const COLORS = ["#10b981", "#34d399", "#0d9488", "#22c55e", "#3b82f6", "#6366f1", "#8b5cf6", "#ec4899", "#ef4444", "#f43f5e", "#f97316", "#eab308", "#64748b"];
const ACTIONS = { "": "No follow-up step", "follow-up": "Ask for a call-back date", meeting: "Book a meeting" };
const GROUPS = [
  ["connected", "Connected", "Outcomes for calls that reached the person. Logged as a conversation."],
  ["not-connected", "Not connected", "Outcomes for calls that didn't reach the person. Logged as a call attempt."],
];

function ColorDot({ color, onChange, label }) {
  const [anchor, setAnchor] = useState(null);
  return (
    <>
      <ButtonBase
        onClick={(e) => setAnchor(e.currentTarget)}
        aria-label={`Colour of ${label}`}
        sx={{ width: 18, height: 18, borderRadius: "50%", bgcolor: color, flexShrink: 0 }}
      />
      <Popover open={Boolean(anchor)} anchorEl={anchor} onClose={() => setAnchor(null)} slotProps={{ paper: { sx: { p: 1 } } }}>
        <Box sx={{ display: "grid", gridTemplateColumns: "repeat(7, 22px)", gap: 0.75 }}>
          {COLORS.map((c) => (
            <ButtonBase
              key={c}
              aria-label={c}
              onClick={() => {
                onChange(c);
                setAnchor(null);
              }}
              sx={{ width: 22, height: 22, borderRadius: "50%", bgcolor: c, outline: c === color ? "2px solid" : "none", outlineOffset: 2, outlineColor: c }}
            />
          ))}
        </Box>
      </Popover>
    </>
  );
}

// Settings → Call outcomes: what a caller picks after each call, split into calls that
// reached the person and calls that didn't. Archived outcomes leave the call desk.
export default function CallOutcomesTab() {
  const { lists, set, save, saving, error, dirty, reset } = useCrmLists(["callOutcomes"]);
  const [showArchived, setShowArchived] = useState(false);
  if (!lists) return error ? <SaveBar error={error} /> : <LoadingState />;

  const all = lists.callOutcomes;
  const update = (value, changes) => set("callOutcomes", all.map((o) => (o.value === value ? { ...o, ...changes } : o)));
  const archived = all.filter((o) => o.archived);
  const add = (group) =>
    set("callOutcomes", [
      ...all,
      { value: `tmp-${Date.now()}`, label: "", group, color: group === "connected" ? "#10b981" : "#3b82f6", action: "", archived: false },
    ]);
  // reorder within a group: swap with the neighbour of the same group
  const moveIn = (group, i, by) => {
    const items = all.filter((o) => o.group === group && !o.archived);
    const moved = move(items, i, by);
    let k = 0;
    set(
      "callOutcomes",
      all.map((o) => (o.group === group && !o.archived ? moved[k++] : o)),
    );
  };

  return (
    <Box>
      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: "1fr 1fr" }, gap: 2, alignItems: "start" }}>
        {GROUPS.map(([group, title, help]) => {
          const items = all.filter((o) => o.group === group && !o.archived);
          return (
            <Card
              key={group}
              title={title}
              count={items.length}
              help={help}
              action={
                <Button size="small" variant="outlined" startIcon={<Plus size={15} />} onClick={() => add(group)}>
                  Add
                </Button>
              }
            >
              <Stack spacing={1}>
                {items.map((o, i) => (
                  <Stack key={o.value} direction="row" spacing={1} sx={{ alignItems: "center", px: 1.25, py: 0.75, border: 1, borderColor: "divider", borderRadius: 1.5 }}>
                    <MoveButtons index={i} count={items.length} label={o.label} onMove={(by) => moveIn(group, i, by)} />
                    <ColorDot color={o.color} label={o.label} onChange={(color) => update(o.value, { color })} />
                    <InputBase
                      autoFocus={!o.label}
                      placeholder="Outcome name"
                      value={o.label}
                      onChange={(e) => update(o.value, { label: e.target.value })}
                      inputProps={{ "aria-label": "Outcome name", maxLength: 60 }}
                      sx={{ flex: "1 1 0", fontSize: 15, fontWeight: 500, minWidth: 60 }}
                    />
                    <TextField
                      select
                      size="small"
                      variant="standard"
                      value={o.action || ""}
                      onChange={(e) => update(o.value, { action: e.target.value })}
                      slotProps={{
                        htmlInput: { "aria-label": `Next step after ${o.label}` },
                        input: { disableUnderline: true },
                        select: { displayEmpty: true },
                      }}
                      sx={{ flex: "0 0 auto", width: { xs: 120, xl: 170 }, "& .MuiSelect-select": { py: 0.25, fontSize: 12, color: o.action ? "primary.main" : "text.disabled" } }}
                    >
                      {Object.entries(ACTIONS).map(([v, l]) => (
                        <MenuItem key={v} value={v} dense>
                          {l}
                        </MenuItem>
                      ))}
                    </TextField>
                    <Tooltip title="Archive: hide from the call desk">
                      <IconButton size="small" onClick={() => update(o.value, { archived: true })} aria-label={`Archive ${o.label}`}>
                        <Archive size={15} />
                      </IconButton>
                    </Tooltip>
                    <Tooltip title="Delete">
                      <IconButton size="small" onClick={() => set("callOutcomes", all.filter((x) => x.value !== o.value))} aria-label={`Delete ${o.label}`}>
                        <Trash2 size={15} />
                      </IconButton>
                    </Tooltip>
                  </Stack>
                ))}
                {!items.length && (
                  <Typography variant="body2" color="text.secondary">
                    No outcomes yet.
                  </Typography>
                )}
              </Stack>
            </Card>
          );
        })}
      </Box>

      <Card
        sx={{ mt: 2 }}
        title={`Archived (${archived.length})`}
        action={
          archived.length > 0 && (
            <Button size="small" onClick={() => setShowArchived((v) => !v)}>
              {showArchived ? "Hide" : "Show"}
            </Button>
          )
        }
      >
        {showArchived && (
          <Stack spacing={1}>
            {archived.map((o) => (
              <Stack key={o.value} direction="row" spacing={1} sx={{ alignItems: "center", px: 1.25, py: 0.75, border: 1, borderColor: "divider", borderRadius: 1.5, opacity: 0.8 }}>
                <Box sx={{ width: 14, height: 14, borderRadius: "50%", bgcolor: o.color }} />
                <Typography sx={{ flex: 1 }}>{o.label}</Typography>
                <Typography variant="caption" color="text.secondary">
                  {o.group === "connected" ? "Connected" : "Not connected"}
                </Typography>
                <Tooltip title="Restore">
                  <IconButton size="small" onClick={() => update(o.value, { archived: false })} aria-label={`Restore ${o.label}`}>
                    <ArchiveRestore size={15} />
                  </IconButton>
                </Tooltip>
              </Stack>
            ))}
          </Stack>
        )}
      </Card>
      <SaveBar dirty={dirty} saving={saving} error={error} onSave={save} onReset={reset} />
    </Box>
  );
}
