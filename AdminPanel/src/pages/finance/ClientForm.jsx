import { useEffect, useState } from "react";
import { useNavigate, useOutletContext, useParams } from "react-router-dom";
import Alert from "@mui/material/Alert";
import Autocomplete from "@mui/material/Autocomplete";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Checkbox from "@mui/material/Checkbox";
import FormControlLabel from "@mui/material/FormControlLabel";
import Grid from "@mui/material/Grid";
import InputAdornment from "@mui/material/InputAdornment";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import { ArrowLeft, Info, Save } from "lucide-react";
import { adminAPI, financeAPI, hasAccess } from "../../services/api";
import { useFeedback } from "../../components/Feedback";
import { LoadingState } from "../../components/common";
import ClientDocuments from "./ClientDocuments";

// eslint-disable-next-line react-refresh/only-export-components
export const STATES = [
  "Andaman and Nicobar Islands", "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chandigarh", "Chhattisgarh",
  "Dadra and Nagar Haveli and Daman and Diu", "Delhi", "Goa", "Gujarat", "Haryana", "Himachal Pradesh", "Jammu and Kashmir",
  "Jharkhand", "Karnataka", "Kerala", "Ladakh", "Lakshadweep", "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya",
  "Mizoram", "Nagaland", "Odisha", "Puducherry", "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana", "Tripura",
  "Uttar Pradesh", "Uttarakhand", "West Bengal",
];

const DESIGNATIONS = ["Owner", "Founder", "Co-founder", "Director", "Managing director", "CEO", "Partner", "Manager", "Marketing head", "Accountant", "Admin"];

const EMPTY = {
  name: "",
  designation: "",
  email: "",
  phone: "",
  company: "",
  billingName: "",
  website: "",
  address: "",
  city: "",
  state: "",
  pincode: "",
  gstin: "",
  pan: "",
  managedBy: "",
  personal: false,
  notes: "",
};

// Same rules the server checks, so mistakes show before saving
const REQUIRED = { name: "Contact name", email: "Email", phone: "Phone", company: "Company / brand name" };
const CHECKS = {
  email: [/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/, "Enter a valid email, like name@company.com"],
  phone: [/^[6-9]\d{9}$/, "Enter a 10-digit mobile number"],
  website: [/^(https?:\/\/)?([a-z0-9-]+\.)+[a-z]{2,}(:\d+)?(\/\S*)?$/i, "Enter a valid website, like https://example.com"],
  gstin: [/^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/, "15 characters, like 22AAAAA0000A1Z5"],
  pan: [/^[A-Z]{5}\d{4}[A-Z]$/, "10 characters, like ABCDE1234F"],
  pincode: [/^\d{6}$/, "6 digits"],
};
// "+91 98765 43210" or "098765 43210" count as the 10-digit number, like on the server
const mobile = (v) => {
  let d = v.replace(/\D/g, "");
  if (d.length === 12 && d.startsWith("91")) d = d.slice(2);
  if (d.length === 11 && d.startsWith("0")) d = d.slice(1);
  return d;
};
const problem = (k, raw = "") => {
  const v = raw.trim();
  if (!v) return REQUIRED[k] ? `${REQUIRED[k]} is required` : "";
  if (!CHECKS[k]) return "";
  return CHECKS[k][0].test(k === "phone" ? mobile(v) : v) ? "" : CHECKS[k][1];
};

// Small (i) at the end of a field; hovering it explains the field
function Hint({ text }) {
  return (
    <InputAdornment position="end" sx={{ mr: 0.5 }}>
      <Tooltip title={text}>
        <Box component="span" sx={{ display: "flex", color: "text.disabled", cursor: "help" }}>
          <Info size={15} />
        </Box>
      </Tooltip>
    </InputAdornment>
  );
}

// Add (/finance/clients/new) or edit (/finance/clients/:id/edit) a client:
// personal details, company and billing details, account settings and documents
export default function ClientForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { notify } = useFeedback();
  // Personal clients are for admin/team members; the super admin doesn't get the option
  const { admin } = useOutletContext() || {};
  // the super admin never has personal clients; others need the Personal clients feature,
  // and someone without Company clients may only add personal ones
  const canMarkPersonal = admin?.role !== "super" && hasAccess(admin, "personalClients");
  const personalOnly = canMarkPersonal && !hasAccess(admin, "companyClients");
  const [team, setTeam] = useState([]);
  const [form, setForm] = useState(EMPTY);
  const [savedManager, setSavedManager] = useState("");
  const [documents, setDocuments] = useState([]);
  const [pending, setPending] = useState([]);
  const [loading, setLoading] = useState(Boolean(id));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    adminAPI.listUsers().then(setTeam).catch(() => {});
    if (id) {
      financeAPI.clients
        .get(id)
        .then(({ client }) => {
          const filled = Object.fromEntries(Object.keys(EMPTY).map((k) => [k, client[k] ?? EMPTY[k]]));
          const managedBy = client.managedBy?._id || client.managedBy || "";
          setSavedManager(managedBy);
          setForm({ ...filled, managedBy, personal: Boolean(client.personal) });
          setDocuments(client.documents || []);
        })
        .catch((e) => setError(e.message))
        .finally(() => setLoading(false));
    } else {
      // a new client is managed by whoever adds it, unless they pick someone else
      adminAPI
        .getProfile()
        .then((res) => res?.admin?._id && setForm((f) => (f.managedBy ? f : { ...f, managedBy: res.admin._id })))
        .catch(() => {});
    }
  }, [id]);

  // Admin/team assign only to themselves or the company (left empty); a client
  // someone else already manages keeps that person as an option
  const myId = admin?._id || admin?.id;
  const managers = canMarkPersonal ? team.filter((t) => t._id === myId || (savedManager && t._id === savedManager)) : team;
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const upper = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value.toUpperCase() }));
  // a field shows its problem once you leave it, or after you try to save
  const [touched, setTouched] = useState({});
  const errors = Object.fromEntries(Object.keys(EMPTY).map((k) => [k, problem(k, String(form[k] ?? ""))]).filter(([, m]) => m));
  const shown = (k) => (touched[k] || touched.all) && errors[k];
  const field = (k, label, { hint, helperText, slotProps, ...props } = {}) => (
    <TextField
      label={label}
      name={k}
      value={form[k]}
      onChange={set(k)}
      onBlur={() => setTouched((t) => ({ ...t, [k]: true }))}
      required={Boolean(REQUIRED[k])}
      {...props}
      slotProps={{ ...slotProps, input: hint ? { endAdornment: <Hint text={hint} /> } : undefined }}
      error={Boolean(shown(k))}
      helperText={shown(k) || helperText}
    />
  );
  const back = () => navigate(id ? `/dashboard/finance/clients/${id}` : "/dashboard/finance/clients");

  const save = async (e) => {
    e.preventDefault();
    const bad = Object.keys(errors);
    if (bad.length) {
      setTouched((t) => ({ ...t, all: true }));
      notify(bad.length > 1 ? `Fix the ${bad.length} highlighted fields` : errors[bad[0]], "error");
      e.currentTarget.querySelector(`[name="${bad[0]}"]`)?.focus();
      return;
    }
    setSaving(true);
    setError("");
    try {
      if (id) {
        await financeAPI.clients.update(id, form);
        notify("Client saved", "success");
        navigate(`/dashboard/finance/clients/${id}`);
        return;
      }
      const { client } = await financeAPI.clients.create(personalOnly ? { ...form, personal: true } : form);
      // files picked before the client existed go up now
      const failed = [];
      for (const p of pending) {
        try {
          await financeAPI.clients.uploadDocument(client._id, p.file, p.kind);
        } catch {
          failed.push(p.file.name);
        }
      }
      if (failed.length) notify(`Client saved, but these files didn't upload: ${failed.join(", ")}`, "warning");
      else notify("Client saved", "success");
      navigate(`/dashboard/finance/clients/${client._id}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingState />;

  const cell = { xs: 12, sm: 6, md: 4 };

  return (
    <Paper component="form" noValidate onSubmit={save} sx={{ overflow: "hidden" }}>
      <Stack
        direction="row"
        sx={{ alignItems: "center", justifyContent: "space-between", gap: 2, px: { xs: 2, sm: 3 }, py: 1.75, borderBottom: 1, borderColor: "divider" }}
      >
        <Typography component="h1" sx={{ fontWeight: 600, fontSize: 17 }} noWrap>
          {id ? `Edit ${form.company || form.name || "client"}` : "Add new client"}
        </Typography>
        <Button startIcon={<ArrowLeft size={16} />} color="inherit" onClick={back} sx={{ fontWeight: 600, flexShrink: 0 }}>
          {id ? "Back to client" : "Back to list"}
        </Button>
      </Stack>

      <Box sx={{ p: { xs: 2, sm: 3 } }}>
        <Grid container spacing={2}>
          <Grid size={cell}>{field("name", "Contact name", { required: true, autoFocus: !id })}</Grid>
          <Grid size={cell}><Autocomplete
              freeSolo
              options={DESIGNATIONS}
              inputValue={form.designation}
              onInputChange={(_, v) => setForm((f) => ({ ...f, designation: v }))}
              renderInput={(params) => <TextField {...params} name="designation" label="Designation" placeholder="Pick or type a role" />}
            /></Grid>
          <Grid size={cell}>{field("email", "Email", { type: "email", hint: "Invoices and payment links go here" })}</Grid>
          <Grid size={cell}>{field("phone", "Phone", { type: "tel", hint: "10-digit mobile, for payment reminders on WhatsApp", slotProps: { htmlInput: { inputMode: "tel", maxLength: 16 } } })}</Grid>
          <Grid size={cell}>{field("company", "Company / brand name")}</Grid>
          <Grid size={cell}>
            {field("billingName", "Billing name", { helperText: "Printed under Bill to on invoices. Blank uses the company name." })}
          </Grid>
          <Grid size={cell}>
            {field("gstin", "GSTIN", { onChange: upper("gstin"), hint: "Only for GST-registered businesses", slotProps: { htmlInput: { maxLength: 15 } } })}
          </Grid>
          <Grid size={cell}>{field("pan", "PAN", { onChange: upper("pan"), slotProps: { htmlInput: { maxLength: 10 } } })}</Grid>
          <Grid size={cell}>{field("website", "Website", { placeholder: "https://" })}</Grid>
          <Grid size={cell}>{field("address", "Billing address", { hint: "Building, street, area" })}</Grid>
          <Grid size={cell}>{field("city", "City")}</Grid>
          <Grid size={cell}>
            <Autocomplete
              options={STATES}
              value={form.state || null}
              onChange={(_, v) => setForm((f) => ({ ...f, state: v || "" }))}
              renderInput={(params) => <TextField {...params} name="state" label="State" placeholder="Search state" />}
            />
          </Grid>
          <Grid size={cell}>{field("pincode", "PIN code", { slotProps: { htmlInput: { inputMode: "numeric", maxLength: 6 } } })}</Grid>
          <Grid size={cell}>
            <Autocomplete
              options={managers}
              value={managers.find((t) => t._id === form.managedBy) || null}
              onChange={(_, t) => setForm((f) => ({ ...f, managedBy: t?._id || "" }))}
              getOptionLabel={(t) => t.username}
              isOptionEqualToValue={(a, b) => a._id === b._id}
              renderOption={({ key, ...props }, t) => (
                <Box component="li" key={key} {...props} sx={{ gap: 1.25 }}>
                  <Box sx={{ width: 26, height: 26, borderRadius: "50%", display: "grid", placeItems: "center", bgcolor: "#fff7e6", color: "primary.dark", fontSize: 12, fontWeight: 700 }}>
                    {t.username.charAt(0).toUpperCase()}
                  </Box>
                  <Box sx={{ minWidth: 0 }}>
                    <Typography sx={{ fontSize: 14 }}>{t.username}</Typography>
                    <Typography variant="caption" color="text.secondary">
                      {t.role === "super" ? "Super admin" : t.role === "admin" ? "Admin" : "Team"}
                    </Typography>
                  </Box>
                </Box>
              )}
              renderInput={(params) => <TextField {...params} name="managedBy" label="Managed by" placeholder={canMarkPersonal ? "Company" : "Unassigned"} />}
            />
          </Grid>
          <Grid size={cell}>{field("notes", "Notes")}</Grid>
          {canMarkPersonal && (
            <Grid size={cell}>
              <FormControlLabel
                sx={{ height: 40, ml: 0 }}
                control={
                  <Checkbox
                    size="small"
                    checked={form.personal || personalOnly}
                    disabled={personalOnly}
                    onChange={(e) => setForm((f) => ({ ...f, personal: e.target.checked }))}
                  />
                }
                label={
                  <Stack direction="row" spacing={0.75} sx={{ alignItems: "center" }}>
                    <span>Personal client</span>
                    <Tooltip title="Only the person managing this client can see it and its invoices, not even the super admin.">
                      <Box component="span" sx={{ display: "flex", color: "text.disabled", cursor: "help" }}>
                        <Info size={15} />
                      </Box>
                    </Tooltip>
                  </Stack>
                }
              />
            </Grid>
          )}
        </Grid>

        <Box sx={{ mt: 3 }}>
          <ClientDocuments clientId={id} documents={documents} onDocuments={setDocuments} pending={pending} onPending={setPending} />
        </Box>

        {error && (
          <Alert severity="error" sx={{ mt: 2.5 }}>
            {error}
          </Alert>
        )}
      </Box>

      <Stack
        direction="row"
        spacing={1.5}
        sx={{ justifyContent: "flex-end", px: { xs: 2, sm: 3 }, py: 1.75, borderTop: 1, borderColor: "divider", bgcolor: "grey.50" }}
      >
        <Button variant="outlined" onClick={back}>
          Cancel
        </Button>
        <Button type="submit" variant="contained" startIcon={<Save size={16} />} disabled={saving}>
          {saving ? "Saving..." : id ? "Save changes" : pending.length ? `Save & upload ${pending.length} file${pending.length > 1 ? "s" : ""}` : "Save client"}
        </Button>
      </Stack>
    </Paper>
  );
}
