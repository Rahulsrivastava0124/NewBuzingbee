import { useState } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Drawer from "@mui/material/Drawer";
import IconButton from "@mui/material/IconButton";
import MenuItem from "@mui/material/MenuItem";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { Plus, X } from "lucide-react";
import { leadAPI } from "../../services/api";
import { useSlideOut } from "../../services/useSlideOut";
import { useLeadOptions } from "./useLeadOptions";
import { byKind } from "./people";

const LABEL = { fontSize: 12, fontWeight: 600, color: "text.secondary" };

// Add a lead in a few seconds from a side panel: the essentials only. "More fields"
// moves what's typed into the full form.
export default function QuickLead({ owners, canAssign, onClose, onSaved, onMore }) {
  const { sources } = useLeadOptions();
  const { open, close, slide } = useSlideOut(onClose);
  const [form, setForm] = useState({ businessName: "", contactPerson: "", email: "", phone: "", source: "", owner: "" });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const source = form.source || Object.keys(sources)[0] || "";

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      const { owner, ...rest } = form;
      const res = await leadAPI.create({ ...rest, source, ...(canAssign && owner ? { owner } : {}) });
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
          <TextField label="Business name" required autoFocus value={form.businessName} onChange={set("businessName")} />
          <TextField label="Contact person" value={form.contactPerson} onChange={set("contactPerson")} />
          <TextField label="Email" type="email" value={form.email} onChange={set("email")} />
          <TextField label="Phone" type="tel" value={form.phone} onChange={set("phone")} placeholder="+91 98765 43210" />
          <TextField select label="Lead source" value={source} onChange={set("source")}>
            {Object.entries(sources).map(([v, l]) => (
              <MenuItem key={v} value={v}>
                {l}
              </MenuItem>
            ))}
          </TextField>
          <Button variant="text" onClick={() => onMore({ ...form, source })} sx={{ alignSelf: "flex-start" }}>
            More fields
          </Button>
          {error && <Alert severity="error">{error}</Alert>}
        </Stack>

        <Box sx={{ px: 3, py: 2, borderTop: 1, borderColor: "divider" }}>
          {canAssign && (
            <TextField select fullWidth size="small" label="Assign to (optional)" value={form.owner} onChange={set("owner")} sx={{ mb: 1.5 }}>
              <MenuItem value="">Me</MenuItem>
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
