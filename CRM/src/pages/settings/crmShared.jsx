import { useCallback, useEffect, useState } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import IconButton from "@mui/material/IconButton";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import { ChevronDown, ChevronUp, Save } from "lucide-react";
import { leadAPI } from "../../services/api";
import { useFeedback } from "../../components/Feedback";
import { setLeadOptions } from "../crm/useLeadOptions";

// Loads the CRM lists, lets a tab edit some of them, and saves only those.
// Also counts how many leads use each value of `countBy` (a lead field), so a tab can
// say "3 leads" and only offer to remove unused options.
// eslint-disable-next-line react-refresh/only-export-components
export function useCrmLists(names, countBy) {
  const { notify } = useFeedback();
  const [lists, setLists] = useState(null);
  const [saved, setSaved] = useState(null);
  const [locked, setLocked] = useState({});
  const [counts, setCounts] = useState({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    leadAPI
      .options()
      .then((res) => {
        const mine = Object.fromEntries(names.map((n) => [n, res.options[n] || []]));
        setLists(mine);
        setSaved(mine);
        setLocked(res.locked || {});
      })
      .catch((e) => setError(e.message || "Could not load the lists"));
    if (countBy) {
      leadAPI
        .getAll()
        .then((res) => {
          const c = {};
          for (const l of res.leads || []) {
            const values = typeof countBy === "function" ? countBy(l) : [l[countBy]];
            for (const v of values) if (v !== undefined && v !== null && v !== "") c[v] = (c[v] || 0) + 1;
          }
          setCounts(c);
        })
        .catch(() => {});
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const set = useCallback((name, items) => setLists((l) => ({ ...l, [name]: typeof items === "function" ? items(l[name]) : items })), []);

  const save = async () => {
    setSaving(true);
    setError("");
    try {
      const res = await leadAPI.saveOptions(lists);
      const mine = Object.fromEntries(names.map((n) => [n, res.options[n]]));
      setLists(mine);
      setSaved(mine);
      setLeadOptions(res.options);
      notify("Saved", "success");
    } catch (e) {
      setError(e.message || "Could not save");
    } finally {
      setSaving(false);
    }
  };
  const dirty = JSON.stringify(lists) !== JSON.stringify(saved);
  const reset = () => setLists(saved);

  return { lists, set, locked, counts, save, saving, error, dirty, reset };
}

// Move item i of a list up (-1) or down (+1)
// eslint-disable-next-line react-refresh/only-export-components
export const move = (items, i, by) => {
  const j = i + by;
  if (j < 0 || j >= items.length) return items;
  const next = [...items];
  [next[i], next[j]] = [next[j], next[i]];
  return next;
};

export function MoveButtons({ index, count, onMove, label }) {
  return (
    <Stack sx={{ mr: 0.5 }}>
      <IconButton size="small" sx={{ p: 0.25 }} disabled={index === 0} onClick={() => onMove(-1)} aria-label={`Move ${label} up`}>
        <ChevronUp size={14} />
      </IconButton>
      <IconButton size="small" sx={{ p: 0.25 }} disabled={index === count - 1} onClick={() => onMove(1)} aria-label={`Move ${label} down`}>
        <ChevronDown size={14} />
      </IconButton>
    </Stack>
  );
}

export function Card({ title, count, help, action, children, sx }) {
  return (
    <Paper sx={{ p: 2.5, ...sx }}>
      <Stack direction="row" spacing={1} sx={{ alignItems: "flex-start", justifyContent: "space-between", mb: 1.5 }}>
        <Box>
          <Typography sx={{ fontWeight: 600 }}>
            {title}
            {count !== undefined && (
              <Box component="span" sx={{ ml: 1, color: "text.secondary", fontWeight: 400, fontSize: 14 }}>
                {count}
              </Box>
            )}
          </Typography>
          {help && (
            <Typography variant="body2" color="text.secondary">
              {help}
            </Typography>
          )}
        </Box>
        {action}
      </Stack>
      {children}
    </Paper>
  );
}

// Save bar under a tab's cards: shows while there are unsaved changes
export function SaveBar({ dirty, saving, error, onSave, onReset }) {
  return (
    <>
      {error && (
        <Alert severity="error" sx={{ mt: 2 }}>
          {error}
        </Alert>
      )}
      <Stack direction="row" spacing={1} sx={{ mt: 2, alignItems: "center" }}>
        <Button variant="contained" startIcon={<Save size={16} />} onClick={onSave} disabled={saving || !dirty}>
          {saving ? "Saving..." : "Save changes"}
        </Button>
        {dirty && (
          <Tooltip title="Undo the changes since the last save">
            <Button color="inherit" onClick={onReset} disabled={saving}>
              Discard
            </Button>
          </Tooltip>
        )}
        {dirty && (
          <Typography variant="body2" color="warning.main">
            Unsaved changes
          </Typography>
        )}
      </Stack>
    </>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export const leadCount = (n) => (n ? `${n} lead${n === 1 ? "" : "s"}` : "Not used yet");
