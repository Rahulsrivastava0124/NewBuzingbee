import { Link as RouterLink } from "react-router-dom";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Checkbox from "@mui/material/Checkbox";
import Chip from "@mui/material/Chip";
import FormControlLabel from "@mui/material/FormControlLabel";
import IconButton from "@mui/material/IconButton";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import { ArrowLeft, ArrowRight, LayoutDashboard, Plus, X } from "lucide-react";

// Opens the dashboard for arranging. Icon only where the top bar has no room for the word
export function CustomizeButton() {
  return (
    <Tooltip title="Add, remove or move what you see here">
      <Button
        component={RouterLink}
        to="/dashboard?customize=1"
        color="inherit"
        aria-label="Customize dashboard"
        sx={{
          minWidth: 40,
          minHeight: 40,
          px: 1.25,
          gap: 1,
          flexShrink: 0,
          color: "text.secondary",
          "& .label": { display: "none", "@media (min-width:1360px)": { display: "inline" } },
        }}
      >
        <LayoutDashboard size={19} />
        <span className="label">Customize</span>
      </Button>
    </Tooltip>
  );
}

// Over the dashboard while it is arranged: what can be added, the default, and saving.
// hidden: [[key, name]]; everyone: null for those who can't change the default
export function CustomizeBar({ hidden, onAdd, onReset, everyone, onEveryone, onCancel, onSave, saving }) {
  return (
    <Paper component="section" aria-label="Customize dashboard" sx={{ p: 2, position: "sticky", top: "-10px", zIndex: 3, boxShadow: "0 6px 20px rgba(24,16,48,.08)" }}>
      <Stack direction="row" sx={{ flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 1.5 }}>
        <Box>
          <Typography variant="h6" component="h2" sx={{ fontSize: 18, lineHeight: 1.35 }}>
            Customize dashboard
          </Typography>
          <Typography color="textSecondary" sx={{ fontSize: 14 }}>
            Use the buttons on a card. On a computer you can also drag it.
          </Typography>
        </Box>
        <Stack direction="row" sx={{ gap: 1, flexWrap: "wrap" }}>
          <Button color="inherit" onClick={onReset} disabled={saving}>
            Back to default
          </Button>
          <Button variant="outlined" onClick={onCancel} disabled={saving}>
            Cancel
          </Button>
          <Button variant="contained" onClick={onSave} disabled={saving}>
            Save
          </Button>
        </Stack>
      </Stack>
      {hidden.length > 0 && (
        <Stack direction="row" sx={{ flexWrap: "wrap", alignItems: "center", gap: 1, mt: 1.5 }}>
          <Typography sx={{ fontWeight: 500 }}>Add</Typography>
          {hidden.map(([key, name]) => (
            <Chip key={key} variant="outlined" icon={<Plus size={15} />} label={name} onClick={() => onAdd(key)} aria-label={`Add ${name}`} />
          ))}
        </Stack>
      )}
      {everyone !== null && (
        <FormControlLabel
          sx={{ mt: 1, mr: 0 }}
          control={<Checkbox size="small" checked={everyone} onChange={(e) => onEveryone(e.target.checked)} />}
          label="Make this the default for everyone who has not arranged their own"
        />
      )}
    </Paper>
  );
}

// One card of the dashboard. While arranging, its own links rest and it can be dragged onto
// another of the same `group`, moved with the arrows or removed.
export function Widget({ id, group, name, editing, prev, next, onMove, onRemove, children }) {
  const type = `widget/${group}`;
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
      sx={{ position: "relative", minWidth: 0, display: "grid", ...(editing && { cursor: "grab", borderRadius: 1.5, outline: "2px dashed", outlineColor: "#cfb8fe", outlineOffset: -1 }) }}
    >
      <Box inert={editing} sx={{ minWidth: 0, display: "grid", gridTemplateColumns: "minmax(0, 1fr)", ...(editing && { "& .panel-action": { visibility: "hidden" } }) }}>
        {children}
      </Box>
      {editing && (
        <Stack
          direction="row"
          role="group"
          aria-label={name}
          sx={{ position: "absolute", top: 8, right: 8, bgcolor: "background.paper", border: 1, borderColor: "divider", borderRadius: 1, boxShadow: "0 2px 8px rgba(24,16,48,.12)" }}
        >
          <IconButton size="small" aria-label={`Move ${name} earlier`} disabled={!prev} onClick={() => onMove(id, prev)} sx={arrow}>
            <ArrowLeft size={16} />
          </IconButton>
          <IconButton size="small" aria-label={`Move ${name} later`} disabled={!next} onClick={() => onMove(id, next)} sx={arrow}>
            <ArrowRight size={16} />
          </IconButton>
          <IconButton size="small" color="error" aria-label={`Remove ${name}`} onClick={() => onRemove(id)} sx={button}>
            <X size={16} />
          </IconButton>
        </Stack>
      )}
    </Box>
  );
}
