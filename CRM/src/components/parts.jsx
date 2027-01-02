import { useState } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import LinearProgress from "@mui/material/LinearProgress";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { useFeedback } from "./Feedback";
import { STATES } from "../utils/plan";

export function Panel({ title, hint, action, children, sx }) {
  return (
    <Paper component="section" sx={{ p: 2, minWidth: 0, ...sx }}>
      {(title || action) && (
        <Stack direction="row" sx={{ justifyContent: "space-between", alignItems: "center", gap: 2, mb: hint ? 0.5 : 2, minHeight: 32 }}>
          <Typography variant="h6" component="h2" sx={{ fontSize: 18, lineHeight: 1.35 }}>
            {title}
          </Typography>
          {action && <Box className="panel-action" sx={{ display: "contents" }}>{action}</Box>}
        </Stack>
      )}
      {hint && (
        <Typography color="text.secondary" sx={{ fontSize: 14, mb: children ? 2 : 0 }}>
          {hint}
        </Typography>
      )}
      {children}
    </Paper>
  );
}

export const StateChip = ({ state }) => <Chip size="small" color={STATES[state]?.color} label={STATES[state]?.label || state} />;

// "3 of 5" with a dash for each, the used ones filled; one bar where there are too many to tell
// apart, and none where there is no limit
export function Used({ label, used, max }) {
  const dashes = max > 0 && max <= 40;
  return (
    <Box>
      <Stack direction="row" sx={{ justifyContent: "space-between", mb: 0.75 }}>
        <Typography sx={{ fontSize: 14.5 }}>{label}</Typography>
        <Typography sx={{ fontSize: 14.5, fontWeight: 500 }}>{max == null ? used : `${used} of ${max}`}</Typography>
      </Stack>
      {dashes && (
        <Box aria-hidden sx={{ display: "flex", gap: max > 12 ? 0.5 : 0.75 }}>
          {Array.from({ length: max }, (_, i) => (
            <Box key={i} sx={{ flex: 1, height: 6, borderRadius: 999, bgcolor: i < used ? "primary.main" : "action.selected" }} />
          ))}
        </Box>
      )}
      {max != null && !dashes && (
        <LinearProgress
          variant="determinate"
          aria-label={label}
          value={Math.min(100, (used / Math.max(1, max)) * 100)}
          sx={{ height: 6, borderRadius: 999, bgcolor: "action.hover" }}
        />
      )}
    </Box>
  );
}

// A dialog with one form: closes on its own after onSave, shows the server's words if it fails
export function FormDialog({ title, save = "Save", busyLabel = "Saving...", disabled, onSave, onClose, width = "xs", children }) {
  const { notify } = useFeedback();
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await onSave();
      onClose();
    } catch (err) {
      if (!err.data?.fields) notify(err.message, "error");
      setBusy(false);
    }
  };
  return (
    <Dialog open onClose={busy ? undefined : onClose} maxWidth={width} slotProps={{ paper: { component: "form", onSubmit: submit, noValidate: true } }}>
      <DialogTitle>{title}</DialogTitle>
      <DialogContent>
        <Stack spacing={2.5} sx={{ pt: 1 }}>
          {children}
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5 }}>
        <Button color="inherit" onClick={onClose} disabled={busy}>
          Cancel
        </Button>
        <Button type="submit" variant="contained" disabled={busy || disabled}>
          {busy ? busyLabel : save}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
