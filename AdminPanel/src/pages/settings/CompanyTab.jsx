import { useEffect, useState } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Grid from "@mui/material/Grid";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { Building2, Save } from "lucide-react";
import { settingsAPI } from "../../services/api";
import { useFeedback } from "../../components/Feedback";
import LogoField from "../../components/LogoField";
import { LoadingState } from "../../components/common";

const EMPTY = {
  name: "",
  legalName: "",
  email: "",
  phone: "",
  website: "",
  address: "",
  city: "",
  state: "",
  postalCode: "",
  country: "India",
  gstin: "",
  pan: "",
  logoUrl: "",
  invoiceFooter: "",
  bankAccountName: "",
  bankName: "",
  bankAccountNumber: "",
  bankIfsc: "",
  upiId: "",
};

export default function CompanyTab() {
  const { notify } = useFeedback();
  const [form, setForm] = useState(EMPTY);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    settingsAPI
      .get()
      .then((data) => setForm({ ...EMPTY, ...data.company }))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  // Logo changes are saved immediately; the rest of the form saves with the button
  const logoSaved = ({ logoUrl }) => setForm((prev) => ({ ...prev, logoUrl }));

  const set = (key) => (e) => setForm((prev) => ({ ...prev, [key]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    if (!form.name.trim()) {
      setError("Company name is required.");
      return;
    }
    setSaving(true);
    try {
      const data = await settingsAPI.saveCompany(form);
      setForm({ ...EMPTY, ...data.company });
      notify("Company details saved", "success");
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingState text="Loading company details..." />;

  return (
    <Paper component="form" onSubmit={submit} sx={{ p: { xs: 2.5, sm: 4 } }}>
      <Stack direction="row" spacing={1.5} sx={{ alignItems: "center", mb: 0.5 }}>
        <Building2 size={22} />
        <Typography variant="h6">Company details</Typography>
      </Stack>
      <Box sx={{ mb: 3 }} />

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      <Grid container spacing={2}>
        <Grid size={{ xs: 12, sm: 6 }}>
          <TextField label="Company name" required value={form.name} onChange={set("name")} />
        </Grid>
        <Grid size={{ xs: 12, sm: 6 }}>
          <TextField
            label="Legal name"
            value={form.legalName}
            onChange={set("legalName")}
            helperText="Registered entity name, if different"
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6 }}>
          <TextField label="Email" type="email" value={form.email} onChange={set("email")} />
        </Grid>
        <Grid size={{ xs: 12, sm: 6 }}>
          <TextField label="Phone" value={form.phone} onChange={set("phone")} />
        </Grid>
        <Grid size={12}>
          <TextField label="Website" value={form.website} onChange={set("website")} placeholder="https://buzingbee.com" />
        </Grid>
        <Grid size={12}>
          <TextField label="Address" value={form.address} onChange={set("address")} />
        </Grid>
        <Grid size={{ xs: 12, sm: 4 }}>
          <TextField label="City" value={form.city} onChange={set("city")} />
        </Grid>
        <Grid size={{ xs: 12, sm: 4 }}>
          <TextField label="State" value={form.state} onChange={set("state")} />
        </Grid>
        <Grid size={{ xs: 12, sm: 4 }}>
          <TextField label="Postal code" value={form.postalCode} onChange={set("postalCode")} />
        </Grid>
        <Grid size={{ xs: 12, sm: 4 }}>
          <TextField label="Country" value={form.country} onChange={set("country")} />
        </Grid>
        <Grid size={{ xs: 12, sm: 4 }}>
          <TextField label="GSTIN" value={form.gstin} onChange={set("gstin")} />
        </Grid>
        <Grid size={{ xs: 12, sm: 4 }}>
          <TextField label="PAN" value={form.pan} onChange={set("pan")} />
        </Grid>
        <Grid size={12}>
          <Typography variant="subtitle2" sx={{ mb: 1 }}>
            Logo
          </Typography>
          <LogoField
            url={form.logoUrl}
            hint="A wide logo on a transparent background looks best on invoices."
            onUpload={(file) => settingsAPI.uploadLogo(file).then(logoSaved)}
            onRemove={() => settingsAPI.removeLogo().then(logoSaved)}
          />
        </Grid>
        <Grid size={12}>
          <Typography variant="subtitle2">Payment details</Typography>
        </Grid>
        <Grid size={{ xs: 12, sm: 6 }}>
          <TextField label="Account holder name" value={form.bankAccountName} onChange={set("bankAccountName")} />
        </Grid>
        <Grid size={{ xs: 12, sm: 6 }}>
          <TextField label="Bank name" value={form.bankName} onChange={set("bankName")} />
        </Grid>
        <Grid size={{ xs: 12, sm: 6 }}>
          <TextField label="Account number" value={form.bankAccountNumber} onChange={set("bankAccountNumber")} />
        </Grid>
        <Grid size={{ xs: 12, sm: 6 }}>
          <TextField label="IFSC" value={form.bankIfsc} onChange={set("bankIfsc")} />
        </Grid>
        <Grid size={12}>
          <TextField label="UPI ID" value={form.upiId} onChange={set("upiId")} placeholder="buzingbee@okaxis" />
        </Grid>
        <Grid size={12}>
          <TextField
            label="Invoice footer"
            multiline
            minRows={2}
            value={form.invoiceFooter}
            onChange={set("invoiceFooter")}
            placeholder="Payment instructions, thank-you note…"
          />
        </Grid>
      </Grid>

      <Box sx={{ mt: 3, display: "flex", justifyContent: "flex-end" }}>
        <Button type="submit" variant="contained" startIcon={<Save />} disabled={saving}>
          {saving ? "Saving..." : "Save company details"}
        </Button>
      </Box>
    </Paper>
  );
}
