import { useState } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import IconButton from "@mui/material/IconButton";
import InputBase from "@mui/material/InputBase";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import { Archive, ArchiveRestore, Plus, Trash2 } from "lucide-react";
import { LoadingState } from "../../components/common";
import { SaveBar, leadCount, useCrmLists } from "./crmShared";

// Settings → Products: what we sell. A lead's "Required services" are picked from this
// list. Renaming updates every lead; a retired product stays on the leads that have it
// but can't be picked again; a product can only be deleted while no lead uses it.
export default function ProductsTab() {
  const { lists, set, locked, counts, save, saving, error, dirty, reset } = useCrmLists(["products"], (l) => l.services || []);
  const [draft, setDraft] = useState("");
  if (!lists) return error ? <SaveBar error={error} /> : <LoadingState />;

  const items = lists.products;
  const update = (i, changes) => set("products", items.map((p, k) => (k === i ? { ...p, ...changes } : p)));
  const add = () => {
    const label = draft.trim();
    if (label && !items.some((p) => p.label.toLowerCase() === label.toLowerCase())) {
      set("products", [{ value: `tmp-${Date.now()}`, label, archived: false }, ...items]);
    }
    setDraft("");
  };

  return (
    <Box>
      <Paper>
        <Stack direction="row" spacing={1} sx={{ p: 1.5, borderBottom: 1, borderColor: "divider" }}>
          <TextField
            size="small"
            fullWidth
            placeholder="Add a product or service"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), add())}
            slotProps={{ htmlInput: { maxLength: 60, "aria-label": "New product or service" } }}
          />
          <Button variant="contained" startIcon={<Plus size={16} />} onClick={add} disabled={!draft.trim()}>
            Add
          </Button>
        </Stack>
        {items.map((p, i) => {
          const used = counts[p.value] || 0;
          const isLocked = (locked.products || []).includes(p.value);
          return (
            <Stack
              key={p.value}
              direction="row"
              spacing={1}
              sx={{ alignItems: "center", px: 2, py: 1, borderTop: i ? 1 : 0, borderColor: "divider", opacity: p.archived ? 0.6 : 1 }}
            >
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <InputBase
                  value={p.label}
                  onChange={(e) => update(i, { label: e.target.value })}
                  inputProps={{ "aria-label": `Name of ${p.label}`, maxLength: 60 }}
                  sx={{ width: "100%", fontSize: 15, fontWeight: 500 }}
                />
                <Typography variant="caption" color="text.secondary">
                  {p.archived ? "Retired · " : ""}
                  {leadCount(used)}
                </Typography>
              </Box>
              {!isLocked && (
                <Tooltip title={p.archived ? "Bring back" : "Retire: can't be picked on new leads"}>
                  <IconButton size="small" onClick={() => update(i, { archived: !p.archived })} aria-label={`${p.archived ? "Restore" : "Retire"} ${p.label}`}>
                    {p.archived ? <ArchiveRestore size={16} /> : <Archive size={16} />}
                  </IconButton>
                </Tooltip>
              )}
              <Tooltip title={isLocked ? "Used by the system; can be renamed, not removed" : used ? "Used by leads: retire it instead" : "Delete"}>
                <span>
                  <IconButton size="small" disabled={isLocked || used > 0} onClick={() => set("products", items.filter((_, k) => k !== i))} aria-label={`Delete ${p.label}`}>
                    <Trash2 size={16} />
                  </IconButton>
                </span>
              </Tooltip>
            </Stack>
          );
        })}
      </Paper>
      <Typography variant="body2" color="text.secondary" sx={{ mt: 1.5 }}>
        This is the list reps choose a lead&apos;s required services from. Renaming a product updates every lead that has it. Retired
        products stay on past leads but can&apos;t be picked again.
      </Typography>
      <SaveBar dirty={dirty} saving={saving} error={error} onSave={save} onReset={reset} />
    </Box>
  );
}
