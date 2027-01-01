import { useState } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Grid from "@mui/material/Grid";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { adminAPI, authHelper, hasAccess } from "../services/api";
import { IconTile, WhatsAppIcon } from "../components/common";
import { useFeedback } from "../components/Feedback";
import { prettyPhone } from "./crm/labels";
import CrmListsTab from "./settings/CrmListsTab";
import LeadFieldsTab from "./settings/LeadFieldsTab";
import LeadStagesTab from "./settings/LeadStagesTab";
import CallOutcomesTab from "./settings/CallOutcomesTab";
import ProductsTab from "./settings/ProductsTab";
import { KeyRound, Mail, Save, User } from "lucide-react";
import { useOutletContext, useSearchParams } from "react-router-dom";
import TextField from "../components/TextField";

function SectionTitle({ icon, title, subtitle }) {
  return (
    <Stack direction="row" spacing={1.5} sx={{ alignItems: "center", mb: 3 }}>
      <IconTile>{icon}</IconTile>
      <Box sx={{ minWidth: 0 }}>
        <Typography variant="h6">{title}</Typography>
        {subtitle && (
          <Typography variant="body2" color="text.secondary">
            {subtitle}
          </Typography>
        )}
      </Box>
    </Stack>
  );
}

function ProfileSettings() {
  const { admin, setAdmin } = useOutletContext();
  const { notify } = useFeedback();
  const [form, setForm] = useState({ username: admin.username, email: admin.email || "" });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const changed = form.username.trim() !== admin.username || form.email.trim() !== (admin.email || "");
  const type = (key) => (e) => {
    setForm({ ...form, [key]: e.target.value });
    setError("");
  };

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const { admin: me, token, expiresAt } = await adminAPI.updateProfile({ username: form.username.trim(), email: form.email.trim() });
      if (token) authHelper.saveToken(token, expiresAt); // a new email ended the old one
      const now = { username: me.username, email: me.email };
      setForm(now);
      setAdmin((a) => ({ ...a, ...now })); // the name at the top of the page too
      notify("Profile saved", "success");
    } catch (err) {
      setError(err.message || "Could not save your profile");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Box>
      <Grid container spacing={1.5} sx={{ alignItems: "flex-start" }}>
        <Grid size={{ xs: 12, lg: 5 }}>
          <Paper component="form" onSubmit={save} sx={{ p: { xs: 2.5, sm: 3 } }}>
            <SectionTitle icon={<User />} title="Your profile" />
            <Grid container spacing={2}>
              {error && (
                <Grid size={12}>
                  <Alert severity="error">{error}</Alert>
                </Grid>
              )}
              <Grid size={{ xs: 12, sm: 6, lg: 12 }}>
                <TextField label="Name" required value={form.username} onChange={type("username")} autoComplete="name" slotProps={{ htmlInput: { maxLength: 60 } }} />
              </Grid>
              <Grid size={{ xs: 12, sm: 6, lg: 12 }}>
                <TextField label="Email" type="email" required value={form.email} onChange={type("email")} autoComplete="email" />
              </Grid>
            </Grid>
            <Stack direction="row" spacing={1} sx={{ justifyContent: "flex-end", mt: 3 }}>
              <Button type="submit" variant="contained" startIcon={<Save />} disabled={saving || !changed}>
                {saving ? "Saving..." : "Save changes"}
              </Button>
            </Stack>
          </Paper>
        </Grid>

        <Grid size={{ xs: 12, lg: 7 }}>
          <Paper sx={{ p: { xs: 2.5, sm: 3 } }}>
            <SectionTitle
              icon={<KeyRound />}
              title="How you sign in"
              subtitle="There are no passwords. Each sign-in uses a one-time code."
            />
            <Stack spacing={2}>
              <Stack direction="row" spacing={1.5} sx={{ alignItems: "flex-start" }}>
                <WhatsAppIcon size={20} style={{ flexShrink: 0, marginTop: 2 }} />
                <Typography variant="body2">
                  <strong>WhatsApp:</strong> a code goes to the mobile number saved on your account
                  {admin.phone ? ` (${prettyPhone(admin.phone)})` : ` (none saved yet; ask ${admin.isOwner ? "BuzingBee" : "your admin"} to add it)`}.
                </Typography>
              </Stack>
              <Stack direction="row" spacing={1.5} sx={{ alignItems: "flex-start" }}>
                <Mail size={20} style={{ flexShrink: 0, marginTop: 2 }} />
                <Typography variant="body2">
                  <strong>Email:</strong> a code goes to {admin.email || "your account email"}. If you change your
                  email here, use the new address next time you sign in.
                </Typography>
              </Stack>
            </Stack>
          </Paper>
        </Grid>
      </Grid>
    </Box>
  );
}

// What the CRM offers on every lead (services/leadOptions.js on the backend). Each has its own row
// in the menu (Shell.jsx); without one of them the page is the person's own profile
const CRM_TABS = { fields: <LeadFieldsTab />, stages: <LeadStagesTab />, outcomes: <CallOutcomesTab />, products: <ProductsTab />, crm: <CrmListsTab /> };

export default function SettingsPage() {
  const [params] = useSearchParams();
  const { admin } = useOutletContext() || {};
  const tab = params.get("tab");
  return (
    <Box key={tab} className="rise">
      {(hasAccess(admin, "crmSettings.update") && CRM_TABS[tab]) || <ProfileSettings />}
    </Box>
  );
}
