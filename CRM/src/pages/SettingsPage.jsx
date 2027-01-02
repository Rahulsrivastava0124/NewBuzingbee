import { useEffect, useState } from "react";
import Alert from "@mui/material/Alert";
import Avatar from "@mui/material/Avatar";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import ButtonBase from "@mui/material/ButtonBase";
import Chip from "@mui/material/Chip";
import MenuItem from "@mui/material/MenuItem";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { useColorScheme } from "@mui/material/styles";
import { Check, ExternalLink, Mail, Phone, Send } from "lucide-react";
import { Link as RouterLink, useLocation, useOutletContext, useSearchParams } from "react-router-dom";
import LogoField from "../components/LogoField";
import TextField from "../components/TextField";
import { LEGAL, WhatsAppIcon } from "../components/common";
import { StateChip } from "../components/parts";
import { useFeedback } from "../components/Feedback";
import { adminAPI, authHelper, crmAPI, hasAccess } from "../services/api";
import { BUZINGBEE, BUZINGBEE_EMAIL, waLink } from "../utils/plan";
import { prettyPhone } from "./crm/labels";
import CrmListsTab from "./settings/CrmListsTab";
import LeadFieldsTab from "./settings/LeadFieldsTab";
import LeadStagesTab from "./settings/LeadStagesTab";
import CallOutcomesTab from "./settings/CallOutcomesTab";
import ProductsTab from "./settings/ProductsTab";

const outside = { target: "_blank", rel: "noopener noreferrer" };
const pad = { p: { xs: 2, sm: 2.5 } };

// A part of the page: what it is on the left, its card on the right
const Section = ({ id, title, text, children }) => (
  <Box
    component="section"
    id={id}
    aria-label={title}
    sx={{ display: "grid", gridTemplateColumns: { xs: "minmax(0, 1fr)", lg: "260px minmax(0, 1fr)" }, columnGap: 5, rowGap: 1.5, py: 3, scrollMarginTop: 8, borderTop: 1, borderColor: "divider" }}
  >
    <Box sx={{ px: 0.5 }}>
      <Typography component="h2" sx={{ fontSize: 16, fontWeight: 500 }}>
        {title}
      </Typography>
      {text && (
        <Typography color="text.secondary" sx={{ fontSize: 14, mt: 0.5, maxWidth: 420 }}>
          {text}
        </Typography>
      )}
    </Box>
    <Box sx={{ minWidth: 0 }}>{children}</Box>
  </Box>
);

// A line of a card: its icon, two lines of words, and what stands at the end
const Line = ({ icon, title, text, end, ...link }) => (
  <Stack
    direction="row"
    {...link}
    sx={{ alignItems: "center", gap: 1.5, px: { xs: 2, sm: 2.5 }, py: 1.5, color: "inherit", textDecoration: "none", "& + &": { borderTop: 1, borderColor: "divider" }, ...(link.href && { "&:hover": { bgcolor: "action.hover" } }) }}
  >
    {icon && <Box sx={{ width: 38, height: 38, flexShrink: 0, display: "grid", placeItems: "center", borderRadius: 1, bgcolor: "var(--subtle)", color: "text.secondary" }}>{icon}</Box>}
    <Box sx={{ flex: 1, minWidth: 0 }}>
      <Typography sx={{ fontSize: 14.5, fontWeight: text ? 500 : 400 }}>{title}</Typography>
      {text && (
        <Typography color="text.secondary" sx={{ fontSize: 14, overflowWrap: "anywhere" }}>
          {text}
        </Typography>
      )}
    </Box>
    {end}
  </Stack>
);

function Profile() {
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
    <Paper component="form" onSubmit={save}>
      <Box sx={{ ...pad, display: "grid", gap: 2, gridTemplateColumns: { xs: "minmax(0, 1fr)", sm: "repeat(2, minmax(0, 1fr))" } }}>
        {error && (
          <Alert severity="error" sx={{ gridColumn: "1 / -1" }}>
            {error}
          </Alert>
        )}
        <TextField label="Name" required value={form.username} onChange={type("username")} autoComplete="name" slotProps={{ htmlInput: { maxLength: 60 } }} />
        <TextField label="Email" type="email" required value={form.email} onChange={type("email")} autoComplete="email" helperText="You also sign in with it. After a change, use the new one." />
      </Box>
      <Stack direction="row" sx={{ justifyContent: "flex-end", px: { xs: 2, sm: 2.5 }, py: 1.5, borderTop: 1, borderColor: "divider" }}>
        <Button type="submit" variant="contained" disabled={saving || !changed}>
          {saving ? "Saving..." : "Save changes"}
        </Button>
      </Stack>
    </Paper>
  );
}

// Light or dark, each shown as a small picture of itself
function Appearance() {
  const { mode, setMode } = useColorScheme();
  return (
    <Box sx={{ display: "grid", gap: 1.5, gridTemplateColumns: "repeat(2, minmax(0, 1fr))", maxWidth: 480 }}>
      {[
        ["light", "Light"],
        ["dark", "Dark"],
      ].map(([value, label]) => {
        const on = mode === value;
        return (
          <ButtonBase
            key={value}
            aria-pressed={on}
            onClick={() => setMode(value)}
            sx={{ display: "block", textAlign: "left", p: 1, border: 1, borderRadius: 1.5, bgcolor: "background.paper", borderColor: on ? "primary.main" : "divider", "&.Mui-focusVisible": { outline: "2px solid", outlineColor: "primary.main" } }}
          >
            <Box aria-hidden data-mui-color-scheme={value} sx={{ display: "flex", height: 92, border: 1, borderColor: "divider", borderRadius: 1, overflow: "hidden", bgcolor: "background.default" }}>
              <Stack sx={{ width: "28%", gap: 0.75, p: 1, bgcolor: "background.paper", borderRight: 1, borderColor: "divider" }}>
                <Box sx={{ height: 6, borderRadius: 999, bgcolor: "primary.main" }} />
                <Box sx={{ height: 6, borderRadius: 999, bgcolor: "divider" }} />
                <Box sx={{ height: 6, borderRadius: 999, bgcolor: "divider" }} />
              </Stack>
              <Stack sx={{ flex: 1, gap: 0.75, p: 1 }}>
                <Box sx={{ width: "55%", height: 6, borderRadius: 999, bgcolor: "text.secondary" }} />
                <Box sx={{ flex: 1, border: 1, borderColor: "divider", borderRadius: 0.75, bgcolor: "background.paper" }} />
              </Stack>
            </Box>
            <Stack direction="row" sx={{ alignItems: "center", justifyContent: "space-between", px: 0.5, pt: 1, minHeight: 30, fontSize: 14.5 }}>
              {label}
              {on && <Box component={Check} size={17} sx={{ color: "primary.main" }} />}
            </Stack>
          </ButtonBase>
        );
      })}
    </Box>
  );
}

const TOPICS = ["Something is not working", "How do I do this?", "Plan and billing", "An idea for the CRM"];

// BuzingBee, by WhatsApp, phone or email, or a message from here (the panel's Enquiries, under Support)
function Support() {
  const { admin } = useOutletContext();
  const { notify } = useFeedback();
  const [topic, setTopic] = useState(TOPICS[0]);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const send = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await crmAPI.askSupport({ topic, message: message.trim() });
      setMessage("");
      notify("Sent. BuzingBee will get back to you.", "success");
    } catch (err) {
      notify(err.message, "error");
    } finally {
      setBusy(false);
    }
  };
  const ways = [
    { icon: <WhatsAppIcon size={19} style={{ color: "#16a34a" }} />, title: "WhatsApp", text: "Chat with us", href: waLink(BUZINGBEE, `Hi BuzingBee, I need help with the CRM of ${admin.company?.name}.`), ...outside },
    { icon: <Phone size={18} />, title: "Call", text: BUZINGBEE, href: `tel:${BUZINGBEE.replace(/\s/g, "")}` },
    { icon: <Mail size={18} />, title: "Email", text: BUZINGBEE_EMAIL, href: `mailto:${BUZINGBEE_EMAIL}` },
  ];
  return (
    <Stack spacing={1.5}>
      <Box sx={{ display: "grid", gap: 1.5, gridTemplateColumns: { xs: "minmax(0, 1fr)", sm: "1fr 1fr 1.35fr" } }}>
        {ways.map((w) => (
          <Paper key={w.title} sx={{ overflow: "hidden" }}>
            <Line component="a" {...w} />
          </Paper>
        ))}
      </Box>
      <Paper component="form" onSubmit={send}>
        <Stack spacing={2} sx={pad}>
          <TextField select label="What is it about?" value={topic} onChange={(e) => setTopic(e.target.value)} sx={{ maxWidth: { sm: 320 } }}>
            {TOPICS.map((t) => (
              <MenuItem key={t} value={t}>
                {t}
              </MenuItem>
            ))}
          </TextField>
          <TextField label="Your message" required multiline minRows={4} value={message} onChange={(e) => setMessage(e.target.value)} slotProps={{ htmlInput: { maxLength: 3000 } }} />
        </Stack>
        <Stack direction="row" sx={{ justifyContent: "flex-end", px: { xs: 2, sm: 2.5 }, py: 1.5, borderTop: 1, borderColor: "divider" }}>
          <Button type="submit" variant="contained" startIcon={<Send />} disabled={busy || !message.trim()}>
            {busy ? "Sending..." : "Send message"}
          </Button>
        </Stack>
      </Paper>
    </Stack>
  );
}

// The person's own page: who they are, how they sign in, how it looks, and help
function Settings() {
  const { admin, setAdmin, role } = useOutletContext();
  const { hash } = useLocation();
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView();
  }, [hash]);
  // the top of the page shows it at once
  const showLogo = ({ logoUrl }) => setAdmin((a) => ({ ...a, company: { ...a.company, logoUrl } }));

  return (
    <Box sx={{ maxWidth: 1120, mx: "auto", px: { md: 2 } }}>
      <Stack direction="row" sx={{ flexWrap: "wrap", alignItems: "center", gap: 2, px: 0.5, pt: { xs: 1.5, md: 2.5 }, pb: 3 }}>
        <Avatar sx={{ width: 60, height: 60, fontSize: 24, fontWeight: 500, bgcolor: "primary.main", color: "primary.contrastText" }}>{admin.username.charAt(0).toUpperCase()}</Avatar>
        <Box sx={{ flex: "1 1 200px", minWidth: 0 }}>
          <Typography noWrap sx={{ fontSize: 22, fontWeight: 500, letterSpacing: "-0.01em", lineHeight: 1.3 }}>
            {admin.username}
          </Typography>
          <Typography color="text.secondary" sx={{ fontSize: 14.5 }}>
            {[role, admin.company?.name].filter(Boolean).join(", ")}
          </Typography>
        </Box>
        {admin.isOwner && (
          <Stack direction="row" sx={{ alignItems: "center", gap: 1.5 }}>
            <StateChip state={admin.company?.state} />
            <Button component={RouterLink} to="/dashboard/plan" variant="outlined">
              Plan &amp; billing
            </Button>
          </Stack>
        )}
      </Stack>

      <Section title="Profile" text="Your name and email, as your team sees them.">
        <Profile />
      </Section>
      {admin.isOwner && (
        <Section title="Company logo" text="Shows at the top of the CRM for your whole team.">
          <Paper sx={pad}>
            <LogoField url={admin.company?.logoUrl} hint="Without one, your company name shows there." onUpload={(file) => crmAPI.uploadLogo(file).then(showLogo)} onRemove={() => crmAPI.removeLogo().then(showLogo)} />
          </Paper>
        </Section>
      )}
      <Section title="Sign-in" text="No passwords to remember. A one-time code comes to either of these.">
        <Paper>
          <Line
            icon={<WhatsAppIcon size={19} style={{ color: "#16a34a" }} />}
            title="WhatsApp"
            text={admin.phone ? prettyPhone(admin.phone) : `Ask ${admin.isOwner ? "BuzingBee" : "your admin"} to add your number`}
            end={<Chip size="small" {...(admin.phone ? { label: "On", color: "success" } : { label: "Not added" })} />}
          />
          <Line icon={<Mail size={18} />} title="Email" text={admin.email || "Add it above"} end={<Chip size="small" {...(admin.email ? { label: "On", color: "success" } : { label: "Not added" })} />} />
        </Paper>
      </Section>
      <Section title="Appearance" text="Kept in this browser only.">
        <Appearance />
      </Section>
      <Section id="support" title="Help & support" text="Monday to Saturday, 9 am to 7 pm.">
        <Support />
      </Section>
      <Section title="Policies" text="How your data is kept, and how to have it deleted.">
        <Paper sx={{ overflow: "hidden" }}>
          {LEGAL.map((l) => (
            <Line key={l.href} component="a" href={l.href} {...outside} title={l.label} end={<Box component={ExternalLink} size={17} aria-hidden sx={{ color: "text.secondary" }} />} />
          ))}
        </Paper>
      </Section>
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
      {(hasAccess(admin, "crmSettings.update") && CRM_TABS[tab]) || <Settings />}
    </Box>
  );
}
