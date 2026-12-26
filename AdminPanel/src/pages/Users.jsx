import { useCallback, useEffect, useState } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Avatar from "@mui/material/Avatar";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import IconButton from "@mui/material/IconButton";
import FormControlLabel from "@mui/material/FormControlLabel";
import MenuItem from "@mui/material/MenuItem";
import Select from "@mui/material/Select";
import Stack from "@mui/material/Stack";
import Switch from "@mui/material/Switch";
import TextField from "@mui/material/TextField";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import { Eye, Pencil, Plus, RefreshCw, ShieldCheck, Trash2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import Checkbox from "@mui/material/Checkbox";
import ListItemText from "@mui/material/ListItemText";
import { SERVICE_LABELS, adminAPI, financeAPI, hasAccess, portalHost } from "../services/api";
import { useFeedback } from "../components/Feedback";
import { LoadingState, PageHeader } from "../components/common";
import DataTable from "../components/DataTable";
import { Modal } from "./finance/shared";
import { money } from "./finance/format";

const ROLE_COLORS = { super: "warning", admin: "primary", team: "default" };
const ROLE_LABELS = { super: "Super admin", admin: "Admin", team: "Team" };
// "other" is for enquiries only, not something a person handles
const SERVICE_KEYS = Object.keys(SERVICE_LABELS).filter((k) => k !== "other");
const EMPTY_USER = { username: "", email: "", phone: "", services: [], role: "team", showBills: false, showCrm: false };

// Two-column form grid (one column on phones); FULL spans both columns
const FORM_GRID = {
  display: "grid",
  gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" },
  minWidth: { sm: 560 }, // the shared Modal sizes to its content
  columnGap: 2,
  rowGap: 2.5,
  pt: 1,
};
const FULL = { gridColumn: "1 / -1" };

// Shared by the Add and Edit dialogs
function PhoneField({ value, onChange }) {
  return (
    <TextField
      label="Phone number"
      type="tel"
      autoComplete="tel"
      value={value.phone}
      onChange={(e) => onChange({ ...value, phone: e.target.value })}
      placeholder="+91 98765 43210"
    />
  );
}

function ServicesField({ value, onChange }) {
  return (
    <TextField
      select
      label="Services they handle"
      value={value.services}
      onChange={(e) => onChange({ ...value, services: e.target.value })}
      sx={FULL}
      slotProps={{
        select: {
          multiple: true,
          renderValue: (selected) => (
            <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.5 }}>
              {selected.map((k) => (
                <Chip key={k} size="small" label={SERVICE_LABELS[k] || k} />
              ))}
            </Box>
          ),
        },
      }}
    >
      {SERVICE_KEYS.map((k) => (
        <MenuItem key={k} value={k}>
          <Checkbox size="small" checked={value.services.includes(k)} sx={{ py: 0 }} />
          <ListItemText primary={SERVICE_LABELS[k]} />
        </MenuItem>
      ))}
    </TextField>
  );
}

export default function Users() {
  const { notify, confirm } = useFeedback();
  const navigate = useNavigate();
  const [me, setMe] = useState(null);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_USER);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  // Expense wallet per user (adminId -> { spent, paid, balance })
  const [wallets, setWallets] = useState({});
  // user being edited: { user, username, email, phone, services }
  const [editing, setEditing] = useState(null);
  const [editError, setEditError] = useState("");

  const isSuper = me?.role === "super";
  // the Users feature: manage the team (team members only, edit only: no roles, bills, pay or delete)
  const canManageTeam = hasAccess(me, "users");
  // Telecallers sign in with a team account too, but they are managed on the Telecallers page.
  // An admin who is also a telecaller still belongs here.
  const rows = users.filter((u) => (isSuper || u.role === "team") && !(u.role === "team" && u.telecaller?.enabled));

  useEffect(() => {
    adminAPI
      .getProfile()
      .then((res) =>
        setMe(
          res?.admin
            ? { id: String(res.admin._id || res.admin.id), role: res.admin.role, access: res.admin.access }
            : null,
        ),
      )
      .catch(() => {});
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [list, walletData] = await Promise.all([
        adminAPI.listUsers(),
        financeAPI.expenseWallets.getAll().catch(() => ({ wallets: [] })),
      ]);
      setUsers(list);
      setWallets(Object.fromEntries((walletData.wallets || []).map((w) => [String(w.adminId), w])));
    } catch (err) {
      notify(err.message || "Could not load users", "error");
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    load();
  }, [load]);

  const handleCreate = async () => {
    setError("");
    if (!form.username || !form.email) {
      setError("Username and email are required");
      return;
    }
    setSaving(true);
    try {
      await adminAPI.createUser(form);
      notify("User created", "success");
      setOpen(false);
      setForm(EMPTY_USER);
      await load();
    } catch (err) {
      setError(err.message || "Could not create user");
    } finally {
      setSaving(false);
    }
  };

  const updateUser = async (user, changes, doneMessage) => {
    try {
      await adminAPI.updateUser(user._id, changes);
      notify(doneMessage, "success");
      await load();
    } catch (err) {
      notify(err.message || "Could not update user", "error");
    }
  };

  const handleRoleChange = (user, nextRole) => {
    if (nextRole !== user.role) updateUser(user, { role: nextRole }, "Role updated");
  };

  const handleDelete = async (user) => {
    const ok = await confirm({
      title: "Remove user",
      message: `Delete ${user.username} (${user.email})? This cannot be undone.`,
      confirmLabel: "Delete",
    });
    if (!ok) return;
    try {
      await adminAPI.deleteUser(user._id);
      notify("User removed", "success");
      await load();
    } catch (err) {
      notify(err.message || "Could not delete user", "error");
    }
  };

  const openEdit = (user) => {
    setEditError("");
    setEditing({
      user,
      username: user.username,
      email: user.email,
      phone: user.phone || "",
      services: user.services || [],
    });
  };

  const submitEdit = async (e) => {
    e.preventDefault();
    const { user, username, email, phone, services } = editing;
    setSaving(true);
    setEditError("");
    try {
      await adminAPI.editUser(user._id, {
        username,
        email,
        phone,
        services,
      });
      notify(`${username} updated`, "success");
      setEditing(null);
      await load();
    } catch (err) {
      setEditError(err.message || "Could not update user");
    } finally {
      setSaving(false);
    }
  };

  // Spent / received / balance columns for each user's expense wallet
  const walletCol = (key, label, render) => ({
    key,
    label,
    align: "right",
    value: (u) => wallets[u._id]?.[key] ?? -Infinity,
    render: (u) => (wallets[u._id] ? render(wallets[u._id]) : "—"),
  });

  if (!canManageTeam) {
    return (
      <Box>
        <PageHeader title="User management" />
        <Alert severity="info">
          You don't have access to user management. Ask the super admin to turn on the Users feature.
        </Alert>
      </Box>
    );
  }

  return (
    <Box>
      <PageHeader
        title={isSuper ? "User management" : "My team"}
        actions={
          <>
            <Button
              variant="outlined"
              startIcon={<RefreshCw size={16} />}
              onClick={load}
              disabled={loading}
            >
              Refresh
            </Button>
            {isSuper && (
              <Button
                variant="contained"
                startIcon={<Plus size={16} />}
                onClick={() => setOpen(true)}
              >
                Add user
              </Button>
            )}
          </>
        }
      />

      {loading ? (
        <LoadingState text="Loading users..." />
      ) : (
        <DataTable
          rows={rows}
          minWidth={1100}
          initialSort={{ key: "role", dir: "asc" }}
          empty={
            isSuper
              ? { icon: <ShieldCheck />, title: "No users", text: "Add someone with the button above." }
              : { icon: <ShieldCheck />, title: "No team members", text: "Ask the super admin to add team members." }
          }
          columns={[
            {
              key: "username",
              label: "User",
              mobile: "title",
              value: (u) => u.username,
              render: (u) => (
                <Stack direction="row" spacing={1.5} sx={{ alignItems: "center" }}>
                  <Avatar sx={{ width: 32, height: 32, fontSize: 14, bgcolor: "primary.main", color: "primary.contrastText" }}>
                    {u.username?.charAt(0).toUpperCase()}
                  </Avatar>
                  <Box sx={{ minWidth: 0 }}>
                    <Typography sx={{ fontWeight: 600 }} noWrap>
                      {u.username}
                      {me?.id === u._id && <Chip size="small" label="you" sx={{ ml: 1 }} />}
                    </Typography>
                  </Box>
                </Stack>
              ),
            },
            { key: "email", label: "Email", value: (u) => u.email || "" },
            { key: "phone", label: "Phone", value: (u) => u.phone || "", render: (u) => u.phone || "—" },
            {
              key: "role",
              label: "Role",
              mobile: "subtitle",
              value: (u) => ({ super: 0, admin: 1, team: 2 })[u.role || "admin"],
              render: (u) =>
                u.role === "super" || !isSuper ? (
                  !isSuper ? (
                    <Chip size="small" label={ROLE_LABELS[u.role] || u.role} color={ROLE_COLORS[u.role]} />
                  ) : (
                  <Chip size="small" label={ROLE_LABELS.super} color={ROLE_COLORS.super} />
                  )
                ) : (
                  <Select
                    size="small"
                    value={u.role || "admin"}
                    onChange={(e) => handleRoleChange(u, e.target.value)}
                    disabled={me?.id === u._id}
                    sx={{ minWidth: 120 }}
                  >
                    <MenuItem value="admin">{ROLE_LABELS.admin}</MenuItem>
                    <MenuItem value="team">{ROLE_LABELS.team}</MenuItem>
                  </Select>
                ),
            },
            // every approved expense they entered, whichever wallet paid it
            walletCol("expenses", "Expenses", (w) => money(w.expenses || 0)),
          ]}
          actions={(u) => {
            const pinned = u.role === "super";
            const isSelf = me?.id === u._id;
            const editBtn = (
              <Tooltip title="Edit user">
                <IconButton size="small" aria-label={`Edit ${u.username}`} onClick={() => openEdit(u)}>
                  <Pencil size={18} />
                </IconButton>
              </Tooltip>
            );
            if (!isSuper) return editBtn;
            return (
              <>
                {editBtn}
                {!pinned && (
                  <Tooltip title="Their expenses and wallet ledger; pay or add balance from there">
                    <Button
                      size="small"
                      variant="contained"
                      startIcon={<Eye size={16} />}
                      onClick={() => navigate(`/dashboard/users/${u._id}/wallet`)}
                      sx={{ whiteSpace: "nowrap" }}
                    >
                      View
                    </Button>
                  </Tooltip>
                )}
                <Tooltip
                  title={pinned ? "Super admin cannot be deleted" : isSelf ? "You cannot delete yourself" : "Delete user"}
                >
                  <span>
                    <IconButton
                      size="small"
                      color="error"
                      aria-label={`Delete ${u.username}`}
                      onClick={() => handleDelete(u)}
                      disabled={pinned || isSelf}
                    >
                      <Trash2 />
                    </IconButton>
                  </span>
                </Tooltip>
              </>
            );
          }}
        />
      )}

      {editing && (
        <Modal wide title={`Edit ${editing.user.username}`} onClose={() => setEditing(null)}>
          <Box component="form" onSubmit={submitEdit}>
            <Box sx={FORM_GRID}>
              <TextField
                label="Name"
                required
                value={editing.username}
                onChange={(e) => setEditing({ ...editing, username: e.target.value })}
                helperText="Full name, e.g. Shivani Kumari"
                autoFocus
              />
              <TextField
                label="Email"
                type="email"
                required
                value={editing.email}
                onChange={(e) => setEditing({ ...editing, email: e.target.value })}
                disabled={editing.user.role === "super"}
                helperText={editing.user.role === "super" ? "The super admin's email is pinned" : " "}
              />
              <PhoneField value={editing} onChange={setEditing} />
              <ServicesField value={editing} onChange={setEditing} />
              {editError && (
                <Alert severity="error" sx={FULL}>
                  {editError}
                </Alert>
              )}
            </Box>
            <DialogActions sx={{ px: 0, pt: 3, pb: 0 }}>
              <Button color="inherit" onClick={() => setEditing(null)}>
                Cancel
              </Button>
              <Button type="submit" variant="contained" disabled={saving}>
                {saving ? "Saving..." : "Save changes"}
              </Button>
            </DialogActions>
          </Box>
        </Modal>
      )}

      <Dialog open={open} onClose={() => setOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle>Add user</DialogTitle>
        <DialogContent dividers>
          <Box sx={FORM_GRID}>
            {error && (
              <Alert severity="error" sx={FULL}>
                {error}
              </Alert>
            )}
            <TextField
              label="Name"
              required
              value={form.username}
              onChange={(e) => setForm({ ...form, username: e.target.value })}
              helperText="Full name, e.g. Shivani Kumari"
              autoFocus
            />
            <TextField
              label="Email"
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              helperText="They sign in with a code sent here or to their WhatsApp"
            />
            <PhoneField value={form} onChange={setForm} />
            <ServicesField value={form} onChange={setForm} />
            <TextField
              select
              label="Role"
              value={form.role}
              // admins usually get the CRM; the switch below can turn it off
              onChange={(e) => setForm({ ...form, role: e.target.value, showCrm: e.target.value === "admin" })}
              helperText={
                <>
                  Signs in at <b>{portalHost(form.role)}</b>
                </>
              }
            >
              <MenuItem value="admin">{ROLE_LABELS.admin}</MenuItem>
              <MenuItem value="team">{ROLE_LABELS.team}</MenuItem>
            </TextField>
            <FormControlLabel
              sx={{ alignSelf: "start", mt: 1 }}
              control={
                <Switch
                  checked={form.showBills}
                  onChange={(e) => setForm({ ...form, showBills: e.target.checked })}
                />
              }
              label="Show bills (Finance section)"
            />
            <FormControlLabel
              sx={{ alignSelf: "start", mt: 1 }}
              control={
                <Switch
                  checked={form.showCrm}
                  onChange={(e) => setForm({ ...form, showCrm: e.target.checked })}
                />
              }
              label={`CRM access (Leads tab and ${portalHost("crm")})`}
            />
          </Box>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button color="inherit" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button variant="contained" onClick={handleCreate} disabled={saving}>
            {saving ? "Saving..." : "Create"}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
