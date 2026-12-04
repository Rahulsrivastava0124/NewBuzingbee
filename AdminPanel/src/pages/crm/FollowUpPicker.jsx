import { useState } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import ButtonBase from "@mui/material/ButtonBase";
import Popover from "@mui/material/Popover";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import DateField from "../../components/DateField";

const time = (d) => d.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });
const inHours = (h) => new Date(Date.now() + h * 3600000);
const tomorrowAt9 = () => {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  d.setHours(9, 0, 0, 0);
  return d;
};
const LABEL = { fontSize: 11, fontWeight: 600, letterSpacing: 0.4, textTransform: "uppercase", color: "text.secondary" };

// Schedule the next follow-up in one click: in 1 hour, in 3 hours, tomorrow 9 am,
// or a custom date and time; an optional note is logged with it.
export default function FollowUpPicker({ anchorEl, onClose, onSave, onClear, busy }) {
  const [note, setNote] = useState("");
  const [custom, setCustom] = useState(null); // null: closed; "": open, nothing picked

  const quick = [
    ["In 1 hour", inHours(1)],
    ["In 3 hours", inHours(3)],
    ["Tomorrow", tomorrowAt9()],
  ];
  const tile = {
    flexDirection: "column",
    alignItems: "flex-start",
    px: 1.25,
    py: 0.75,
    border: 1,
    borderColor: "divider",
    borderRadius: 1.5,
    textAlign: "left",
    "&:hover": { borderColor: "primary.main", bgcolor: "action.hover" },
  };
  const save = (when) => onSave(when, note.trim());

  return (
    <Popover
      open={Boolean(anchorEl)}
      anchorEl={anchorEl}
      onClose={onClose}
      anchorOrigin={{ vertical: "bottom", horizontal: "left" }}
      slotProps={{ paper: { sx: { p: 2, width: 300 } } }}
    >
      <Typography sx={{ ...LABEL, mb: 1 }}>Schedule follow-up</Typography>
      <Typography sx={{ ...LABEL, fontSize: 10, mb: 0.75 }}>Quick</Typography>
      <Box sx={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 1 }}>
        {quick.map(([label, when]) => (
          <ButtonBase key={label} sx={tile} disabled={busy} onClick={() => save(when)}>
            <Typography variant="body2" sx={{ fontWeight: 600 }}>
              {label}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {time(when)}
            </Typography>
          </ButtonBase>
        ))}
        <ButtonBase
          sx={{ ...tile, ...(custom !== null && { borderColor: "primary.main" }) }}
          onClick={() => setCustom((c) => (c === null ? "" : null))}
          aria-expanded={custom !== null}
        >
          <Typography variant="body2" sx={{ fontWeight: 600 }}>
            Custom
          </Typography>
          <Typography variant="caption" color="text.secondary">
            date &amp; time
          </Typography>
        </ButtonBase>
      </Box>
      {custom !== null && (
        <Box sx={{ mt: 1.5 }}>
          <DateField time label="Follow up at" value={custom} onChange={(e) => setCustom(e.target.value)} />
        </Box>
      )}
      <TextField
        fullWidth
        multiline
        minRows={2}
        size="small"
        placeholder="Add a note (optional)"
        value={note}
        onChange={(e) => setNote(e.target.value)}
        slotProps={{ htmlInput: { "aria-label": "Follow-up note", maxLength: 500 } }}
        sx={{ mt: 1.5 }}
      />
      <Stack direction="row" spacing={1} sx={{ mt: 1.5, justifyContent: "flex-end" }}>
        {onClear && (
          <Button color="error" disabled={busy} onClick={onClear} sx={{ mr: "auto" }}>
            Clear
          </Button>
        )}
        <Button color="inherit" onClick={onClose}>
          Cancel
        </Button>
        {custom !== null && (
          <Button variant="contained" disabled={busy || !custom} onClick={() => save(new Date(custom))}>
            Save
          </Button>
        )}
      </Stack>
    </Popover>
  );
}
