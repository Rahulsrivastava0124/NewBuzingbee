import { useState } from "react";
import { Link as RouterLink } from "react-router-dom";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import ButtonBase from "@mui/material/ButtonBase";
import IconButton from "@mui/material/IconButton";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import { ArrowLeft, ArrowRight, Check, LayoutDashboard, Plus, RotateCcw, X } from "lucide-react";
import { Modal } from "../components/Modal";
import TextField from "../components/TextField";

// In the header while the Dashboard is open. Only its icon where there is no room for the word
export const CustomizeButton = () => (
  <Tooltip title="Add, remove, resize or move what you see here">
    <Button component={RouterLink} to="/dashboard/home?customize=1" color="inherit" aria-label="Customize dashboard" sx={{ minWidth: 40, px: { xs: 1, lg: 1.5 }, gap: 1, border: { lg: 1 }, borderColor: { lg: "divider" } }}>
      <LayoutDashboard size={19} />
      <Box component="span" sx={{ display: { xs: "none", lg: "inline" } }}>
        Customize
      </Box>
    </Button>
  </Tooltip>
);

// Everything the dashboard can have; a press adds it or takes it off
function Gallery({ widgets, onAdd, onRemove, onClose }) {
  return (
    <Modal title="Widgets" onClose={onClose} wide>
      {[
        ["Numbers", widgets.filter((w) => w.card)],
        ["Graphs", widgets.filter((w) => !w.card)],
      ].map(([group, list]) => (
        <Box key={group} sx={{ "& + &": { mt: 3 } }}>
          <Typography component="h3" color="text.secondary" sx={{ fontSize: 14, mb: 1 }}>
            {group}
          </Typography>
          <Box sx={{ display: "grid", gap: 1.25, gridTemplateColumns: { xs: "minmax(0, 1fr)", sm: "repeat(2, minmax(0, 1fr))" } }}>
            {list.map(({ key, name, on, about: [icon, tone, text] }) => (
              <ButtonBase
                key={key}
                aria-pressed={on}
                aria-label={`${on ? "Remove" : "Add"} ${name}`}
                onClick={() => (on ? onRemove(key) : onAdd(key))}
                sx={{ justifyContent: "flex-start", textAlign: "left", gap: 1.5, p: 1.5, border: 1, borderRadius: 1.5, borderColor: on ? "primary.main" : "divider", "&:hover": { bgcolor: "action.hover" }, "&.Mui-focusVisible": { outline: "2px solid", outlineColor: "primary.main" } }}
              >
                <Box sx={{ width: 38, height: 38, flexShrink: 0, display: "grid", placeItems: "center", borderRadius: 1, color: `var(--${tone})`, bgcolor: `var(--${tone}-bg)` }}>
                  <Box component={icon} size={19} />
                </Box>
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Typography sx={{ fontSize: 14.5, fontWeight: 500, lineHeight: 1.4 }}>{name}</Typography>
                  <Typography color="text.secondary" sx={{ fontSize: 13, lineHeight: 1.4 }}>
                    {text}
                  </Typography>
                </Box>
                <Box sx={{ width: 26, height: 26, flexShrink: 0, display: "grid", placeItems: "center", borderRadius: "50%", ...(on ? { bgcolor: "primary.main", color: "primary.contrastText" } : { color: "text.secondary" }) }}>
                  {on ? <Check size={16} /> : <Plus size={18} />}
                </Box>
              </ButtonBase>
            ))}
          </Box>
        </Box>
      ))}
      <Stack direction="row" sx={{ justifyContent: "flex-end", mt: 3 }}>
        <Button variant="contained" onClick={onClose}>
          Done
        </Button>
      </Stack>
    </Modal>
  );
}

// Over the dashboard while it is arranged. widgets: [{ key, name, card, about, on }];
// everyone: null for those who can't change their team's
export function CustomizeBar({ widgets, onAdd, onRemove, onReset, everyone, onEveryone, onCancel, onSave, saving }) {
  const [adding, setAdding] = useState(false);
  return (
    <Paper component="section" aria-label="Customize dashboard" sx={{ p: 1.5, position: "sticky", top: 0, zIndex: 3, boxShadow: "0 6px 20px rgba(0,0,0,.1)" }}>
      <Stack direction="row" sx={{ flexWrap: "wrap", alignItems: "center", gap: 1 }}>
        <Typography component="h2" sx={{ fontSize: 16, fontWeight: 500, px: 0.5, mr: "auto", width: { xs: "100%", sm: "auto" } }}>
          Customize dashboard
        </Typography>
        <Button variant="outlined" startIcon={<Plus />} onClick={() => setAdding(true)} disabled={saving}>
          Add widget
        </Button>
        {everyone !== null && (
          <TextField
            select
            label="Save for"
            value={everyone ? "team" : "me"}
            onChange={(e) => onEveryone(e.target.value === "team")}
            helperText="My team: whoever has arranged their own keeps theirs."
            sx={{ width: 160 }}
          >
            <MenuItem value="me">Only me</MenuItem>
            <MenuItem value="team">My team</MenuItem>
          </TextField>
        )}
        <Tooltip title="Back to default">
          <span>
            <Button color="inherit" aria-label="Back to default" onClick={onReset} disabled={saving} sx={{ minWidth: 40, px: 1 }}>
              <RotateCcw size={18} />
            </Button>
          </span>
        </Tooltip>
        <Button variant="outlined" onClick={onCancel} disabled={saving}>
          Cancel
        </Button>
        <Button variant="contained" onClick={onSave} disabled={saving}>
          Save
        </Button>
      </Stack>
      {adding && <Gallery widgets={widgets} onAdd={onAdd} onRemove={onRemove} onClose={() => setAdding(false)} />}
    </Paper>
  );
}

// Small: three graphs in a row, medium: two, large: the whole row. Number cards share what is left of theirs
const SIZES = [["s", "Small"], ["m", "Medium"], ["l", "Large"]];
const WIDTHS = { s: { xs: "calc(50% - 6px)", sm: "180px" }, m: { xs: "100%", sm: "372px" }, l: "100%" };

// One card of the dashboard. While arranging, its own links rest and it can be dragged onto
// another of the same `group`, moved with the arrows, resized or removed.
// span: how many of a row's six parts a graph takes
export function Widget({ id, group, size, span, name, editing, prev, next, onMove, onSize, onRemove, children }) {
  const [anchor, setAnchor] = useState(null);
  const type = `widget/${group}`;
  const now = size || (group === "card" ? "s" : "m");
  const accept = (e) => editing && e.dataTransfer.types.includes(type) && e.preventDefault();
  const button = { width: 30, height: 30, borderRadius: 1 };
  // below lg the big cards are under each other, so their arrows point up and down
  const arrow = { ...button, "& svg": { transform: { xs: group === "panel" ? "rotate(90deg)" : "none", lg: "none" } } };
  return (
    <Box
      draggable={editing}
      onDragStart={(e) => e.dataTransfer.setData(type, id)}
      onDragEnter={accept}
      onDragOver={accept}
      onDrop={(e) => {
        const from = e.dataTransfer.getData(type);
        if (!editing || !from) return;
        e.preventDefault();
        if (from !== id) onMove(from, id);
      }}
      sx={{
        position: "relative",
        minWidth: 0,
        display: "grid",
        ...(group === "card" ? { flexGrow: now === "m" ? 2 : 1, flexBasis: WIDTHS[now] } : { gridColumn: { lg: `span ${span}` } }),
        ...(editing && { cursor: "grab", borderRadius: 1.5, outline: "1px dashed var(--line-strong)", "&:hover, &:focus-within": { outlineColor: "var(--mui-palette-primary-main)" } }),
      }}
    >
      <Box inert={editing} sx={{ minWidth: 0, display: "grid", gridTemplateColumns: "minmax(0, 1fr)", ...(editing && { "& .panel-action": { visibility: "hidden" } }) }}>
        {children}
      </Box>
      {editing && (
        <Stack
          direction="row"
          role="group"
          aria-label={name}
          // never over its name
          sx={{ position: "absolute", right: 8, ...(group === "card" ? { bottom: 8 } : { top: 8 }), bgcolor: "background.paper", border: 1, borderColor: "divider", borderRadius: 1, boxShadow: "0 2px 8px rgba(0,0,0,.14)" }}
        >
          <IconButton size="small" aria-label={`Move ${name} earlier`} disabled={!prev} onClick={() => onMove(id, prev)} sx={arrow}>
            <ArrowLeft size={16} />
          </IconButton>
          <IconButton size="small" aria-label={`Move ${name} later`} disabled={!next} onClick={() => onMove(id, next)} sx={arrow}>
            <ArrowRight size={16} />
          </IconButton>
          <Tooltip title="Size">
            <IconButton size="small" aria-label={`Size of ${name}: ${SIZES.find(([s]) => s === now)[1]}`} aria-haspopup="menu" onClick={(e) => setAnchor(e.currentTarget)} sx={{ ...button, fontSize: 13.5, fontWeight: 500 }}>
              {now.toUpperCase()}
            </IconButton>
          </Tooltip>
          <IconButton size="small" color="error" aria-label={`Remove ${name}`} onClick={() => onRemove(id)} sx={button}>
            <X size={16} />
          </IconButton>
          <Menu anchorEl={anchor} open={Boolean(anchor)} onClose={() => setAnchor(null)}>
            {SIZES.map(([s, label]) => (
              <MenuItem key={s} selected={s === now} onClick={() => (setAnchor(null), onSize(s))}>
                {label}
              </MenuItem>
            ))}
          </Menu>
        </Stack>
      )}
    </Box>
  );
}
