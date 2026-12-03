import { useEffect, useState } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import IconButton from "@mui/material/IconButton";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import { Plus, Save, Trash2 } from "lucide-react";
import { leadAPI } from "../../services/api";
import { useFeedback } from "../../components/Feedback";
import { LoadingState } from "../../components/common";
import { setLeadOptions } from "../crm/useLeadOptions";

const LISTS = [
  ["sources", "Lead sources", "Where the lead came from."],
  ["industries", "Industries", "The lead's business type."],
  ["lostReasons", "Lost reasons", "Why a deal was lost."],
];

// One editable list: rename in place, remove, add new
function OptionList({ title, help, items, locked, onChange }) {
  const [draft, setDraft] = useState("");
  const add = () => {
    const label = draft.trim();
    if (!label) return;
    if (items.some((o) => o.label.toLowerCase() === label.toLowerCase())) {
      setDraft("");
      return;
    }
    onChange([...items, { label }]);
    setDraft("");
  };
  return (
    <Paper sx={{ p: 2.5 }}>
      <Typography variant="h6" sx={{ fontSize: 16 }}>
        {title}
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        {help}
      </Typography>
      <Stack spacing={1}>
        {items.map((o, i) => {
          const isLocked = locked.includes(o.value);
          return (
            <Stack key={o.value || `new-${i}`} direction="row" spacing={1} sx={{ alignItems: "center" }}>
              <TextField
                size="small"
                fullWidth
                value={o.label}
                slotProps={{ htmlInput: { "aria-label": `${title} option ${i + 1}`, maxLength: 60 } }}
                onChange={(e) => onChange(items.map((x, k) => (k === i ? { ...x, label: e.target.value } : x)))}
              />
              <Tooltip title={isLocked ? "Used by the system; can be renamed, not removed" : "Remove"}>
                <span>
                  <IconButton
                    aria-label={`Remove ${o.label}`}
                    disabled={isLocked}
                    onClick={() => onChange(items.filter((_, k) => k !== i))}
                  >
                    <Trash2 size={16} />
                  </IconButton>
                </span>
              </Tooltip>
            </Stack>
          );
        })}
        {!items.length && (
          <Typography variant="body2" color="text.secondary">
            No options yet.
          </Typography>
        )}
        <Stack direction="row" spacing={1} sx={{ pt: 1 }}>
          <TextField
            size="small"
            fullWidth
            placeholder={`Add ${title.toLowerCase().replace(/s$/, "")}`}
            value={draft}
            slotProps={{ htmlInput: { maxLength: 60 } }}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                add();
              }
            }}
          />
          <Button variant="outlined" startIcon={<Plus size={16} />} onClick={add} disabled={!draft.trim()}>
            Add
          </Button>
        </Stack>
      </Stack>
    </Paper>
  );
}

// Super admin and admins manage the master lists behind the lead dropdowns
export default function CrmListsTab() {
  const { notify } = useFeedback();
  const [lists, setLists] = useState(null);
  const [locked, setLocked] = useState({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    leadAPI
      .options()
      .then((res) => {
        setLists(res.options);
        setLocked(res.locked || {});
      })
      .catch((e) => setError(e.message || "Could not load the lists"));
  }, []);

  const save = async () => {
    setSaving(true);
    setError("");
    try {
      const res = await leadAPI.saveOptions(lists);
      setLists(res.options);
      setLeadOptions(res.options);
      notify("CRM lists saved", "success");
    } catch (e) {
      setError(e.message || "Could not save the lists");
    } finally {
      setSaving(false);
    }
  };

  if (!lists) return error ? <Alert severity="error">{error}</Alert> : <LoadingState />;

  return (
    <Box>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        These lists fill the dropdowns on every lead. Renaming an option updates the leads that use it. An option can only
        be removed once no lead uses it.
      </Typography>
      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: "repeat(3, 1fr)" }, gap: 2, alignItems: "start" }}>
        {LISTS.map(([name, title, help]) => (
          <OptionList
            key={name}
            title={title}
            help={help}
            items={lists[name]}
            locked={locked[name] || []}
            onChange={(items) => setLists((l) => ({ ...l, [name]: items }))}
          />
        ))}
      </Box>
      {error && (
        <Alert severity="error" sx={{ mt: 2 }}>
          {error}
        </Alert>
      )}
      <Button variant="contained" startIcon={<Save size={16} />} onClick={save} disabled={saving} sx={{ mt: 2 }}>
        {saving ? "Saving..." : "Save lists"}
      </Button>
    </Box>
  );
}
