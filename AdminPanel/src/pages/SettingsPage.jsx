import { useEffect, useState } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Grid from "@mui/material/Grid";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Tab from "@mui/material/Tab";
import Tabs from "@mui/material/Tabs";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { adminAPI, hasAccess } from "../services/api";
import { IconTile, LoadingState, PageHeader } from "../components/common";
import CompanyTab from "./settings/CompanyTab";
import EmailTab from "./settings/EmailTab";
import WhatsAppTab from "./settings/WhatsAppTab";
import ActivityTab from "./settings/ActivityTab";
import PaymentTab from "./settings/PaymentTab";
import CrmListsTab from "./settings/CrmListsTab";
import LeadFieldsTab from "./settings/LeadFieldsTab";
import LeadStagesTab from "./settings/LeadStagesTab";
import CallOutcomesTab from "./settings/CallOutcomesTab";
import ProductsTab from "./settings/ProductsTab";
import ServicesTab from "./settings/ServicesTab";
import ButtonBase from "@mui/material/ButtonBase";
import { BriefcaseBusiness, Building2, Database, GitBranch, KeyRound, Landmark, ListChecks, ListTodo, Mail, MessageCircle, Package, Save, ScrollText, User } from "lucide-react";
import { useOutletContext, useSearchParams } from "react-router-dom";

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
  const [loading, setLoading] = useState(true);
  const [profileSaving, setProfileSaving] = useState(false);
  const [error, setError] = useState("");
  const [profileError, setProfileError] = useState("");
  const [profileSuccess, setProfileSuccess] = useState("");
  const [profile, setProfile] = useState(null);
  const [form, setForm] = useState({ username: "", email: "" });

  useEffect(() => {
    const loadProfile = async () => {
      setLoading(true);
      setError("");
      try {
        const response = await adminAPI.getProfile();
        const admin = response?.admin || null;
        setProfile(admin);
        setForm({ username: admin?.username || "", email: admin?.email || "" });
      } catch (err) {
        setError(err.message || "Failed to load profile");
      } finally {
        setLoading(false);
      }
    };
    loadProfile();
  }, []);

  const handleInputChange = (key) => (event) => {
    setForm((prev) => ({ ...prev, [key]: event.target.value }));
    setProfileSuccess("");
    setProfileError("");
  };

  const handleReset = () => {
    setForm({ username: profile?.username || "", email: profile?.email || "" });
    setProfileError("");
    setProfileSuccess("");
  };

  const handleProfileSubmit = async (event) => {
    event.preventDefault();
    setProfileError("");
    setProfileSuccess("");

    const payload = { username: form.username.trim(), email: form.email.trim() };
    if (!payload.username || !payload.email) {
      setProfileError("Username and email are required.");
      return;
    }

    setProfileSaving(true);
    try {
      const response = await adminAPI.updateProfile(payload);
      const updatedAdmin = response?.admin || null;
      setProfile((prev) => ({ ...prev, ...updatedAdmin }));
      setForm({
        username: updatedAdmin?.username || payload.username,
        email: updatedAdmin?.email || payload.email,
      });
      setProfileSuccess(response?.message || "Profile updated successfully.");
    } catch (err) {
      setProfileError(err.message || "Failed to update profile");
    } finally {
      setProfileSaving(false);
    }
  };

  if (loading) return <LoadingState text="Loading profile settings..." />;

  return (
    <Box>
      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      <Grid container spacing={3} sx={{ alignItems: "flex-start" }}>
        <Grid size={{ xs: 12, lg: 5 }}>
          <Paper component="form" onSubmit={handleProfileSubmit} sx={{ p: { xs: 2.5, sm: 3 } }}>
            <SectionTitle
              icon={<User />}
              title="Profile"
              subtitle={`ID: ${profile?._id || profile?.id || "—"}`}
            />
            <Grid container spacing={2}>
              {profileError && (
                <Grid size={12}>
                  <Alert severity="error">{profileError}</Alert>
                </Grid>
              )}
              {profileSuccess && (
                <Grid size={12}>
                  <Alert severity="success">{profileSuccess}</Alert>
                </Grid>
              )}
              <Grid size={{ xs: 12, sm: 6, lg: 12 }}>
                <TextField
                  label="Username"
                  value={form.username}
                  onChange={handleInputChange("username")}
                  autoComplete="username"
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 6, lg: 12 }}>
                <TextField
                  label="Email"
                  type="email"
                  value={form.email}
                  onChange={handleInputChange("email")}
                  autoComplete="email"
                />
              </Grid>
            </Grid>
            <Stack direction="row" spacing={1} sx={{ justifyContent: "flex-end", mt: 3 }}>
              <Button variant="outlined" onClick={handleReset} disabled={profileSaving}>
                Reset
              </Button>
              <Button type="submit" variant="contained" startIcon={<Save />} disabled={profileSaving}>
                {profileSaving ? "Saving..." : "Save changes"}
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
                <MessageCircle size={20} style={{ flexShrink: 0, marginTop: 2 }} />
                <Typography variant="body2">
                  <strong>WhatsApp:</strong> a code goes to the mobile number saved on your account
                  {profile?.phone ? ` (${profile.phone})` : " (none saved yet; ask the super admin to add it)"}.
                </Typography>
              </Stack>
              <Stack direction="row" spacing={1.5} sx={{ alignItems: "flex-start" }}>
                <Mail size={20} style={{ flexShrink: 0, marginTop: 2 }} />
                <Typography variant="body2">
                  <strong>Email:</strong> a code goes to {profile?.email || "your account email"}. If you change your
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

const TABS = [
  { key: "profile", label: "Profile", icon: <User size={18} />, group: "Account" },
  // Super admin's payment details live on the Company tab
  { key: "payment", label: "Payment details", icon: <Landmark size={18} />, notSuper: true, group: "Account" },
  { key: "company", label: "Company", icon: <Building2 size={18} />, superOnly: true, group: "Workspace" },
  { key: "email", label: "Email (SMTP)", icon: <Mail size={18} />, superOnly: true, group: "Workspace" },
  { key: "whatsapp", label: "WhatsApp", icon: <MessageCircle size={18} />, superOnly: true, group: "Workspace" },
  // what BuzingBee sells; invoice line items pick from it
  { key: "services", label: "Services", icon: <BriefcaseBusiness size={18} />, superOnly: true, group: "Workspace" },
  { key: "activity", label: "Activity log", icon: <ScrollText size={18} />, superOnly: true, group: "Workspace" },
  // what the CRM offers on every lead (services/leadOptions.js on the backend)
  { key: "fields", label: "Lead fields", icon: <Database size={18} />, managers: true, group: "CRM customization" },
  { key: "stages", label: "Lead stages", icon: <GitBranch size={18} />, managers: true, group: "CRM customization" },
  { key: "outcomes", label: "Call outcomes", icon: <ListTodo size={18} />, managers: true, group: "CRM customization" },
  { key: "products", label: "Products", icon: <Package size={18} />, managers: true, group: "CRM customization" },
  { key: "crm", label: "Sources & industries", icon: <ListChecks size={18} />, managers: true, group: "CRM customization" },
];
const GROUPS = ["Account", "Workspace", "CRM customization"];

export default function SettingsPage() {
  const [params, setParams] = useSearchParams();
  const { admin } = useOutletContext() || {};
  const isSuper = admin?.role === "super";
  // CRM customization tabs: the CRM settings feature
  const isManager = hasAccess(admin, "crmSettings");
  const tabs = TABS.filter((t) => (t.superOnly ? isSuper : t.notSuper ? !isSuper : t.managers ? isManager : true));
  const current = tabs.some((t) => t.key === params.get("tab"))
    ? params.get("tab")
    : "profile";

  return (
    <Box>
      <PageHeader
        title="Settings"
      />
      {/* Phones: tabs. Wider screens: a grouped menu on the left */}
      <Tabs
        value={current}
        onChange={(_, value) => setParams({ tab: value }, { replace: true })}
        variant="scrollable"
        scrollButtons="auto"
        sx={{ mb: 3, borderBottom: 1, borderColor: "divider", display: { md: "none" } }}
      >
        {tabs.map((t) => (
          <Tab
            key={t.key}
            value={t.key}
            label={t.label}
            icon={t.icon}
            iconPosition="start"
            sx={{ minHeight: 48 }}
          />
        ))}
      </Tabs>

      <Box sx={{ display: { md: "grid" }, gridTemplateColumns: "220px minmax(0, 1fr)", gap: 4, alignItems: "start" }}>
        <Box component="nav" aria-label="Settings" sx={{ display: { xs: "none", md: "block" }, position: "sticky", top: 16 }}>
          {GROUPS.map((group) => {
            const items = tabs.filter((t) => t.group === group);
            if (!items.length) return null;
            return (
              <Box key={group} sx={{ mb: 2.5 }}>
                <Typography variant="caption" sx={{ display: "block", px: 1.5, mb: 0.75, fontWeight: 600, letterSpacing: 0.6, color: "text.secondary", textTransform: "uppercase" }}>
                  {group}
                </Typography>
                {items.map((t) => {
                  const on = t.key === current;
                  return (
                    <ButtonBase
                      key={t.key}
                      onClick={() => setParams({ tab: t.key }, { replace: true })}
                      aria-current={on ? "page" : undefined}
                      sx={{
                        width: "100%",
                        justifyContent: "flex-start",
                        gap: 1.25,
                        px: 1.5,
                        py: 1,
                        borderRadius: 1.5,
                        fontSize: 15,
                        color: on ? "primary.dark" : "text.primary",
                        fontWeight: on ? 600 : 400,
                        bgcolor: on ? "action.selected" : "transparent",
                        "&:hover": { bgcolor: on ? "action.selected" : "action.hover" },
                      }}
                    >
                      {t.icon}
                      {t.label}
                    </ButtonBase>
                  );
                })}
              </Box>
            );
          })}
        </Box>
        <Box sx={{ minWidth: 0 }}>
          {current === "profile" && <ProfileSettings />}
          {current === "payment" && <PaymentTab />}
          {current === "company" && <CompanyTab />}
          {current === "email" && <EmailTab />}
          {current === "whatsapp" && <WhatsAppTab />}
          {current === "services" && <ServicesTab />}
          {current === "activity" && <ActivityTab />}
          {current === "fields" && <LeadFieldsTab />}
          {current === "stages" && <LeadStagesTab />}
          {current === "outcomes" && <CallOutcomesTab />}
          {current === "products" && <ProductsTab />}
          {current === "crm" && <CrmListsTab />}
        </Box>
      </Box>
    </Box>
  );
}
