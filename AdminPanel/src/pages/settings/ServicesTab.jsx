import { useCallback, useEffect, useState } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import FormControlLabel from "@mui/material/FormControlLabel";
import Grid from "@mui/material/Grid";
import IconButton from "@mui/material/IconButton";
import Stack from "@mui/material/Stack";
import Switch from "@mui/material/Switch";
import TextField from "@mui/material/TextField";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import { BriefcaseBusiness, Pencil, Plus, Trash2 } from "lucide-react";
import { financeAPI } from "../../services/api";
import { useFeedback } from "../../components/Feedback";
import DataTable from "../../components/DataTable";
import { LoadingState, SearchField } from "../../components/common";
import { Modal } from "../finance/shared";
import { BILLING_OPTIONS, money } from "../finance/format";

const EMPTY = { name: "", description: "", sac: "", rate: "", unit: "", billing: "one-time", active: true };
const UNITS = ["one-time", "per month", "per year", "per hour", "per post", "per page"];

// Same rules the server checks
const problems = (f) => ({
  name: !f.name.trim() ? "Service name is required" : "",
  rate: f.rate !== "" && (!(Number(f.rate) >= 0) || Number.isNaN(Number(f.rate))) ? "Enter 0 or more" : "",
  sac: f.sac && !/^\d{4,8}$/.test(f.sac) ? "4 to 8 digits, like 998361" : "",
});

// Super admin: the services BuzingBee sells. Invoice line items pick from this list.
export default function ServicesTab() {
  const { notify, confirm } = useFeedback();
  const [services, setServices] = useState(null);
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState(null); // form values; _id when editing
  const [tried, setTried] = useState(false);
  const [saving, setSaving] = useState(false);

  const load = useCallback(
    () =>
      financeAPI.services
        .list({ all: 1 })
        .then((d) => setServices(d.services || []))
        .catch((e) => notify(e.message, "error")),
    [notify],
  );
  useEffect(() => {
    load();
  }, [load]);

  if (!services) return <LoadingState text="Loading services..." />;

  const open = (s) => {
    setTried(false);
    setEditing(s ? { ...EMPTY, ...s, rate: String(s.rate ?? "") } : { ...EMPTY });
  };
  const set = (k) => (e) => setEditing((f) => ({ ...f, [k]: e.target.value }));
  const errors = editing ? problems(editing) : {};
  const show = (k) => tried && errors[k];

  const save = async (e) => {
    e.preventDefault();
    setTried(true);
    if (Object.values(errors).some(Boolean)) return;
    setSaving(true);
    try {
      const body = { ...editing, rate: editing.rate === "" ? 0 : Number(editing.rate) };
      if (editing._id) await financeAPI.services.update(editing._id, body);
      else await financeAPI.services.create(body);
      notify(editing._id ? "Service saved" : "Service added", "success");
      setEditing(null);
      load();
    } catch (err) {
      notify(err.message, "error");
    } finally {
      setSaving(false);
    }
  };

  const toggle = async (s) => {
    try {
      await financeAPI.services.update(s._id, { active: !s.active });
      setServices((list) => list.map((x) => (x._id === s._id ? { ...x, active: !s.active } : x)));
    } catch (err) {
      notify(err.message, "error");
    }
  };

  const remove = async (s) => {
    const yes = await confirm({
      title: "Delete service?",
      message: `Delete "${s.name}"? Invoices that already use it keep their line text and rate.`,
      confirmLabel: "Delete",
    });
    if (!yes) return;
    try {
      await financeAPI.services.remove(s._id);
      notify("Service deleted", "success");
      load();
    } catch (err) {
      notify(err.message, "error");
    }
  };

  const q = search.trim().toLowerCase();
  const rows = q ? services.filter((s) => `${s.name} ${s.description} ${s.sac}`.toLowerCase().includes(q)) : services;

  const columns = [
    {
      key: "name",
      label: "Service",
      mobile: "title",
      value: (s) => s.name,
      render: (s) => (
        <Box sx={{ minWidth: 0 }}>
          <Typography sx={{ fontWeight: 600, fontSize: 14 }}>{s.name}</Typography>
        </Box>
      ),
    },
    {
      key: "description",
      label: "Description",
      value: (s) => s.description || "",
      render: (s) => (
        <Typography variant="body2" color="text.secondary" noWrap sx={{ maxWidth: 320 }} title={s.description || ""}>
          {s.description || "—"}
        </Typography>
      ),
    },
    { key: "sac", label: "SAC", value: (s) => s.sac || "—" },
    {
      key: "rate",
      label: "Rate",
      align: "right",
      value: (s) => s.rate,
      render: (s) => money(s.rate),
    },
    { key: "unit", label: "Unit", value: (s) => s.unit || "—" },
    {
      key: "billing",
      label: "Billing",
      value: (s) => Object.fromEntries(BILLING_OPTIONS)[s.billing] || "One-time",
    },
    {
      key: "active",
      label: "Status",
      value: (s) => (s.active ? "Active" : "Hidden"),
      render: (s) => (
        <Chip
          size="small"
          label={s.active ? "Active" : "Hidden"}
          sx={{ bgcolor: s.active ? "#166534" : "#9ca3af", color: "#fff", fontWeight: 600, height: 22, fontSize: 12 }}
        />
      ),
    },
  ];

  return (
    <Box>
      <DataTable
        columns={columns}
        rows={rows}
        minWidth={940}
        countLabel="services"
        onRowClick={open}
        empty={{
          icon: <BriefcaseBusiness />,
          title: q ? "No matching services" : "No services yet",
          text: q ? "Try another search." : "Add what you sell, with its usual rate. Invoices can then pick from this list.",
        }}
        toolbar={
          <Stack direction={{ xs: "column", md: "row" }} spacing={1.5} sx={{ alignItems: { md: "center" }, px: { xs: 0.5, sm: 1 } }}>
            <Box sx={{ flex: 1 }}>
              <Typography variant="h6" sx={{ fontSize: 17 }}>
                Services
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Picked on invoice line items. Hidden ones stay out of the picker.
              </Typography>
            </Box>
            <SearchField value={search} onChange={setSearch} placeholder="Search services..." sx={{ width: { md: 240 } }} />
            <Button variant="contained" startIcon={<Plus />} onClick={() => open(null)} sx={{ flexShrink: 0 }}>
              Add service
            </Button>
          </Stack>
        }
        actions={(s) => (
          <>
            <Tooltip title={s.active ? "Hide from invoices" : "Show on invoices"}>
              <Switch size="small" checked={s.active} onChange={() => toggle(s)} slotProps={{ input: { "aria-label": `Show ${s.name} on invoices` } }} />
            </Tooltip>
            <Tooltip title="Edit">
              <IconButton size="small" aria-label={`Edit ${s.name}`} onClick={() => open(s)}>
                <Pencil size={17} />
              </IconButton>
            </Tooltip>
            <Tooltip title="Delete">
              <IconButton size="small" color="error" aria-label={`Delete ${s.name}`} onClick={() => remove(s)}>
                <Trash2 size={17} />
              </IconButton>
            </Tooltip>
          </>
        )}
      />

      {editing && (
        <Modal title={editing._id ? "Edit service" : "Add service"} onClose={() => setEditing(null)} busy={saving}>
          <Box component="form" noValidate onSubmit={save}>
            <Grid container spacing={2} sx={{ pt: 1 }}>
              <Grid size={12}>
                <TextField
                  autoFocus
                  required
                  label="Service name"
                  value={editing.name}
                  onChange={set("name")}
                  error={Boolean(show("name"))}
                  helperText={show("name") || "Printed on the invoice line, e.g. SEO package"}
                  slotProps={{ htmlInput: { maxLength: 120 } }}
                />
              </Grid>
              <Grid size={12}>
                <TextField
                  label="Description"
                  value={editing.description}
                  onChange={set("description")}
                  multiline
                  minRows={2}
                  helperText="Optional. What's included, for your team"
                  slotProps={{ htmlInput: { maxLength: 500 } }}
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  type="number"
                  label="Default rate (₹)"
                  value={editing.rate}
                  onChange={set("rate")}
                  error={Boolean(show("rate"))}
                  helperText={show("rate") || "Filled in on the invoice; can be changed there"}
                  slotProps={{ htmlInput: { min: 0, step: "any" } }}
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField select label="Billed" value={editing.unit} onChange={set("unit")} slotProps={{ select: { native: true } }}>
                  <option value="">Not set</option>
                  {UNITS.map((u) => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ))}
                </TextField>
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  select
                  label="Billing"
                  value={editing.billing || "one-time"}
                  onChange={set("billing")}
                  helperText="Monthly and yearly services make a new invoice each period"
                  slotProps={{ select: { native: true } }}
                >
                  {BILLING_OPTIONS.map(([v, label]) => (
                    <option key={v} value={v}>
                      {label}
                    </option>
                  ))}
                </TextField>
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  label="SAC code"
                  value={editing.sac}
                  onChange={(e) => setEditing((f) => ({ ...f, sac: e.target.value.replace(/\D/g, "") }))}
                  error={Boolean(show("sac"))}
                  helperText={show("sac") || "GST code for the service (optional)"}
                  slotProps={{ htmlInput: { inputMode: "numeric", maxLength: 8 } }}
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <FormControlLabel
                  sx={{ height: 40, ml: 0 }}
                  control={<Switch checked={editing.active} onChange={(e) => setEditing((f) => ({ ...f, active: e.target.checked }))} />}
                  label="Show on invoices"
                />
              </Grid>
            </Grid>
            <Stack direction="row" spacing={1.5} sx={{ justifyContent: "flex-end", mt: 3 }}>
              <Button variant="outlined" onClick={() => setEditing(null)} disabled={saving}>
                Cancel
              </Button>
              <Button type="submit" variant="contained" disabled={saving}>
                {saving ? "Saving..." : editing._id ? "Save service" : "Add service"}
              </Button>
            </Stack>
          </Box>
        </Modal>
      )}
    </Box>
  );
}
