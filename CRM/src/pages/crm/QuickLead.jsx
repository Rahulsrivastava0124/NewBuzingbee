import { useState } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Drawer from "@mui/material/Drawer";
import IconButton from "@mui/material/IconButton";
import MenuItem from "@mui/material/MenuItem";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { Plus, X } from "lucide-react";
import TextField from "../../components/TextField";
import { leadAPI } from "../../services/api";
import { useSlideOut } from "../../services/useSlideOut";
import { useLeadOptions } from "./useLeadOptions";
import { CustomInput, LeadInput } from "./LeadInputs";
import { toForm, toLead } from "./leadFormData";
import { byKind } from "./people";

const LABEL = { fontSize: 12, fontWeight: 500, color: "text.secondary" };

const ESSENTIALS = ["businessName", "contactPerson", "email", "phone", "source"];

// Add a lead in a few seconds from a side panel: the essentials and what the company requires. "More fields"
// moves what's typed into the full form.
export default function QuickLead({ owners, canAssign, onClose, onSaved, onMore }) {
  const { sources, lists, builtin, byService } = useLeadOptions();
  const { open, close, slide } = useSlideOut(onClose);
  const [typed, setForm] = useState(toForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const set = (k) => (e) => setForm((now) => ({ ...now, [k]: e.target.value }));
  const form = { ...typed, source: typed.source || Object.keys(sources)[0] || "" };
  const lead = toLead(form, lists.fields);

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      const { owner, ...rest } = lead;
      const res = await leadAPI.create({ ...rest, ...(canAssign && owner ? { owner } : {}) });
      onSaved(res.lead);
    } catch (err) {
      setError(err.message || "Could not add the lead");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Drawer anchor="right" open={open} onClose={close} slotProps={{ transition: slide, paper: { sx: { width: { xs: "100%", sm: 440 } } } }}>
      <Box component="form" onSubmit={submit} sx={{ display: "flex", flexDirection: "column", height: "100%" }}>
        <Box sx={{ px: 3, pt: 2.5, pb: 2, borderBottom: 1, borderColor: "divider" }}>
          <Stack direction="row" sx={{ alignItems: "center", justifyContent: "space-between" }}>
            <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
              <Plus size={18} />
              <Typography variant="h6" component="h2">
                Add lead
              </Typography>
            </Stack>
            <IconButton onClick={close} aria-label="Close">
              <X size={18} />
            </IconButton>
          </Stack>
          <Typography variant="body2" color="text.secondary">
            Add a lead straight to the CRM. You can fill in the rest later.
          </Typography>
        </Box>

        <Stack spacing={2.25} sx={{ flex: 1, overflowY: "auto", px: 3, py: 2.5 }}>
          <Typography sx={LABEL}>Details</Typography>
          {[...ESSENTIALS, ...lists.builtins.map((f) => f.value).filter((v) => !ESSENTIALS.includes(v) && !builtin(v).archived && (builtin(v).required || (v === "services" && byService)))].map((name) => (
            <LeadInput key={name} name={name} form={form} set={set} autoFocus={name === "businessName"} />
          ))}
          {lists.fields
            .filter((f) => f.required && !f.archived)
            .map((f) => (
              <CustomInput key={f.value} field={f} value={form.custom[f.value]} onChange={(v) => setForm((now) => ({ ...now, custom: { ...now.custom, [f.value]: v } }))} />
            ))}
          <Button variant="text" onClick={() => onMore(lead)} sx={{ alignSelf: "flex-start" }}>
            More fields
          </Button>
          {error && <Alert severity="error">{error}</Alert>}
        </Stack>

        <Box sx={{ px: 3, py: 2, borderTop: 1, borderColor: "divider" }}>
          {canAssign && (
            <TextField select fullWidth size="small" label="Assign to (optional)" value={form.owner} onChange={set("owner")} sx={{ mb: 1.5 }} slotProps={{ select: { displayEmpty: true }, inputLabel: { shrink: true } }}>
              <MenuItem value="">{byService ? "By service, or me" : "Me"}</MenuItem>
              {byKind(owners, (o) => (
                <MenuItem key={o._id} value={o._id}>
                  {o.username}
                </MenuItem>
              ))}
            </TextField>
          )}
          <Stack direction="row" spacing={1.5}>
            <Button fullWidth variant="outlined" color="inherit" startIcon={<X size={16} />} onClick={close} disabled={saving}>
              Cancel
            </Button>
            <Button fullWidth type="submit" variant="contained" startIcon={<Plus size={16} />} disabled={saving}>
              {saving ? "Adding..." : "Add lead"}
            </Button>
          </Stack>
        </Box>
      </Box>
    </Drawer>
  );
}
