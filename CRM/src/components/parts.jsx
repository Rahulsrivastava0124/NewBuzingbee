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
    <Paper component="section" sx={{ p: { xs: 2.5, sm: 3 }, ...sx }}>
      {(title || action) && (
        <Stack direction="row" sx={{ justifyContent: "space-between", alignItems: "center", gap: 2, mb: hint ? 0.5 : 2, minHeight: 32 }}>
          <Typography component="h2" sx={{ fontSize: 17, fontWeight: 600 }}>
            {title}
          </Typography>
          {action}
        </Stack>
      )}
      {hint && (
        <Typography color="text.secondary" sx={{ fontSize: 14.5, mb: children ? 2.5 : 0 }}>
          {hint}
        </Typography>
      )}
      {children}
    </Paper>
  );
}

export const StateChip = ({ state }) => <Chip size="small" color={STATES[state]?.color} label={STATES[state]?.label || state} />;

// "3 of 5" with a bar; no bar where there is no limit
export function Used({ label, used, max }) {
  return (
    <Box>
      <Stack direction="row" sx={{ justifyContent: "space-between", mb: 0.75 }}>
        <Typography sx={{ fontSize: 14.5 }}>{label}</Typography>
        <Typography sx={{ fontSize: 14.5, fontWeight: 600 }}>{max == null ? used : `${used} of ${max}`}</Typography>
      </Stack>
      {max != null && (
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
export function FormDialog({ title, save = "Save", busyLabel = "Saving...", disabled, onSave, onClose, width = "xs", extra, children }) {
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
        {extra && <Box sx={{ mr: "auto" }}>{extra}</Box>}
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
