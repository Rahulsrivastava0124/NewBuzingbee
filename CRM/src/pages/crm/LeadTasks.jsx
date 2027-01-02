import { useCallback, useEffect, useState } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import MenuItem from "@mui/material/MenuItem";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { PhoneForwarded } from "lucide-react";
import TextField from "../../components/TextField";
import { mobileAPI } from "../../services/api";
import { useFeedback } from "../../components/Feedback";
import { fmtDateTime } from "./labels";

const STATUS = {
  open: { label: "Waiting", color: "warning" },
  seen: { label: "Seen", color: "info" },
  done: { label: "Called", color: "success" },
  cancelled: { label: "Cancelled", color: "default" },
};

// Managers: ask someone to call this lead now. The task shows in that person's
// field app; it closes when they log the call outcome for this lead.
export default function LeadTasks({ leadId, ownerId, owners }) {
  const { notify } = useFeedback();
  const [tasks, setTasks] = useState([]);
  // the phone app is for telecallers (an admin who also takes calls has it too)
  const callers = owners.filter((o) => o.telecaller?.enabled);
  const [picked, setAssignee] = useState(ownerId || "");
  const assignee = callers.some((o) => o._id === picked) ? picked : "";
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);

  const load = useCallback(() => {
    mobileAPI
      .leadTasks(leadId)
      .then((res) => setTasks(res.tasks || []))
      .catch(() => {});
  }, [leadId]);

  useEffect(() => {
    load();
  }, [load]);

  const assign = async () => {
    if (!assignee) {
      notify("Pick who should make the call", "warning");
      return;
    }
    setSaving(true);
    try {
      await mobileAPI.createTask({ leadId, assigneeId: assignee, note });
      setNote("");
      notify("Call task sent to the field app", "success");
      load();
    } catch (err) {
      notify(err.message || "Could not create the task", "error");
    } finally {
      setSaving(false);
    }
  };

  const cancel = async (task) => {
    try {
      await mobileAPI.cancelTask(task.id);
      load();
    } catch (err) {
      notify(err.message || "Could not cancel the task", "error");
    }
  };

  return (
    <Paper sx={{ p: { xs: 2, md: 3 } }}>
      <Stack direction="row" spacing={1.5} sx={{ alignItems: "center", mb: 2 }}>
        <Box sx={{ width: 36, height: 36, borderRadius: 1, display: "grid", placeItems: "center", bgcolor: "var(--amber-bg)", color: "var(--amber)" }}>
          <PhoneForwarded size={18} />
        </Box>
        <Box>
          <Typography variant="h6" sx={{ lineHeight: 1.3 }}>
            Call tasks
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Ask a telecaller to call this lead from the phone app
          </Typography>
        </Box>
      </Stack>

      <Stack spacing={1.5}>
        <TextField
          select
          size="small"
          label="Which telecaller should call"
          value={assignee}
          onChange={(e) => setAssignee(e.target.value)}
          disabled={!callers.length}
          error={!callers.length}
          helperText={callers.length ? undefined : "Add a telecaller first, on the Telecallers page"}
        >
          {callers.map((o) => (
            <MenuItem key={o._id} value={o._id}>
              {o.username}
              {String(o._id) === String(ownerId) ? " (owner)" : ""}
            </MenuItem>
          ))}
        </TextField>
        <TextField
          size="small"
          label="Note (optional)"
          placeholder="e.g. Confirm the meeting time"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          slotProps={{ htmlInput: { maxLength: 500 } }}
        />
        <Button variant="contained" onClick={assign} disabled={saving} startIcon={<PhoneForwarded size={16} />}>
          {saving ? "Sending…" : "Assign call now"}
        </Button>
      </Stack>

      {tasks.length > 0 && (
        <Box sx={{ mt: 2.5, "& > div + div": { borderTop: 1, borderColor: "divider" } }}>
          {tasks.map((t) => {
            const s = STATUS[t.status] || STATUS.open;
            const open = t.status === "open" || t.status === "seen";
            return (
              <Box key={t.id} sx={{ py: 1.25 }}>
                <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
                  <Chip size="small" label={s.label} color={s.color} variant="outlined" />
                  <Typography variant="body2" sx={{ fontWeight: 500, flex: 1, minWidth: 0 }} noWrap>
                    {t.assignee?.username || "Someone"}
                    {t.outcome ? ` · ${t.outcome}` : ""}
                  </Typography>
                  {open && (
                    <Button size="small" color="inherit" onClick={() => cancel(t)}>
                      Cancel
                    </Button>
                  )}
                </Stack>
                {t.note && (
                  <Typography variant="body2" sx={{ mt: 0.5 }}>
                    {t.note}
                  </Typography>
                )}
                <Typography variant="caption" color="text.secondary">
                  {fmtDateTime(t.createdAt)} by {t.createdBy?.username || "a manager"}
                  {t.doneAt ? ` · called ${fmtDateTime(t.doneAt)}` : ""}
                </Typography>
              </Box>
            );
          })}
        </Box>
      )}
    </Paper>
  );
}
