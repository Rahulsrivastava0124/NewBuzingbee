import { useCallback, useEffect, useState } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Chip from "@mui/material/Chip";
import MenuItem from "@mui/material/MenuItem";
import Paper from "@mui/material/Paper";
import Select from "@mui/material/Select";
import Switch from "@mui/material/Switch";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import { FEATURES, adminAPI } from "../services/api";
import { useFeedback } from "../components/Feedback";
import { LoadingState, PageHeader } from "../components/common";

const ROLE_LABELS = { super: "Super admin", admin: "Admin", team: "Team" };
const ROLE_COLORS = { super: "warning", admin: "primary", team: "default" };

// Every switch on one grid. Finance and CRM are the older showBills / showCrm
// switches; the rest are the per-user feature switches (Admin.FEATURES on the server).
const BASE_COLUMNS = [
  {
    key: "finance",
    group: "Finance",
    label: "Finance",
    hint: "Invoices, payments, expenses and the wallet",
    isOn: (u) => u.access?.finance === true,
    change: (on) => ({ showBills: on }),
  },
  {
    key: "crm",
    group: "CRM",
    label: "CRM",
    hint: "Leads, calls and the field app",
    isOn: (u) => u.access?.crm === true,
    // super admin and admins always have the CRM; only team access is a choice
    pinned: (u) => u.role !== "team",
    change: (on) => ({ showCrm: on }),
  },
  ...FEATURES.map((f) => ({
    ...f,
    isOn: (u) => u.access?.[f.key] === true,
    change: (on) => ({ access: { [f.key]: on } }),
  })),
];
// Columns side by side under their group heading; the main Finance / CRM switch leads each group
const GROUPS = ["Finance", "CRM", "Website", "Team"];
const COLUMNS = GROUPS.flatMap((g) => BASE_COLUMNS.filter((c) => c.group === g));

export default function Permissions() {
  const { notify } = useFeedback();
  const [me, setMe] = useState(null);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  // "userId:column" while that change is saving
  const [saving, setSaving] = useState("");

  const load = useCallback(async () => {
    try {
      const [profile, list] = await Promise.all([adminAPI.getProfile(), adminAPI.listUsers()]);
      setMe(profile?.admin ? { id: String(profile.admin._id), role: profile.admin.role } : null);
      setUsers(list);
    } catch (err) {
      notify(err.message || "Could not load users", "error");
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    load();
  }, [load]);

  const save = async (user, key, changes, message) => {
    setSaving(`${user._id}:${key}`);
    try {
      await adminAPI.updateUser(user._id, changes);
      notify(message, "success");
      await load();
    } catch (err) {
      notify(err.message || "Could not update permissions", "error");
    } finally {
      setSaving("");
    }
  };

  if (loading) return <LoadingState text="Loading users..." />;
  if (me?.role !== "super") {
    return (
      <Box>
        <PageHeader title="Roles & Permissions" />
        <Alert severity="info">Only the super admin can change roles and permissions.</Alert>
      </Box>
    );
  }

  return (
    <Box>
      <PageHeader
        title="Roles & Permissions"
        subtitle="Choose each person's role and which parts of the panel they can use. Changes apply on their next click."
      />
      <TableContainer component={Paper} variant="outlined">
        <Table size="small" aria-label="Roles and permissions">
          <TableHead>
            <TableRow>
              <TableCell colSpan={4} />
              {GROUPS.map((g) => (
                <TableCell
                  key={g}
                  align="center"
                  colSpan={COLUMNS.filter((c) => c.group === g).length}
                  sx={{ fontWeight: 600, borderLeft: 1, borderColor: "divider" }}
                >
                  {g}
                </TableCell>
              ))}
            </TableRow>
            <TableRow>
              <TableCell>User</TableCell>
              <TableCell>Email</TableCell>
              <TableCell>Phone</TableCell>
              <TableCell>Role</TableCell>
              {COLUMNS.map((c) => (
                <TableCell key={c.key} align="center" sx={{ whiteSpace: "nowrap" }}>
                  <Tooltip title={c.hint}>
                    <span>{c.label}</span>
                  </Tooltip>
                </TableCell>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {users.map((u) => {
              const isSuperRow = u.role === "super";
              const isSelf = me?.id === u._id;
              return (
                <TableRow key={u._id} hover>
                  <TableCell>
                    <Typography variant="body2" sx={{ fontWeight: 500 }}>
                      {u.username}
                    </Typography>
                  </TableCell>
                  <TableCell sx={{ whiteSpace: "nowrap" }}>{u.email}</TableCell>
                  <TableCell sx={{ whiteSpace: "nowrap" }}>{u.phone || "—"}</TableCell>
                  <TableCell>
                    {isSuperRow || isSelf ? (
                      <Chip size="small" label={ROLE_LABELS[u.role] || u.role} color={ROLE_COLORS[u.role]} />
                    ) : (
                      <Select
                        size="small"
                        value={u.role}
                        disabled={saving === `${u._id}:role`}
                        onChange={(e) =>
                          save(u, "role", { role: e.target.value }, `${u.username} is now ${ROLE_LABELS[e.target.value]}`)
                        }
                        inputProps={{ "aria-label": `Role for ${u.username}` }}
                        sx={{ minWidth: 110 }}
                      >
                        <MenuItem value="admin">{ROLE_LABELS.admin}</MenuItem>
                        <MenuItem value="team">{ROLE_LABELS.team}</MenuItem>
                      </Select>
                    )}
                  </TableCell>
                  {COLUMNS.map((c) => {
                    const on = c.isOn(u);
                    const locked = isSuperRow || c.pinned?.(u);
                    return (
                      <TableCell key={c.key} align="center">
                        <Tooltip title={locked ? `${ROLE_LABELS[u.role]} always has ${c.label}` : ""}>
                          <span>
                            <Switch
                              size="small"
                              checked={on}
                              disabled={locked || saving === `${u._id}:${c.key}`}
                              onChange={(e) =>
                                save(
                                  u,
                                  c.key,
                                  c.change(e.target.checked),
                                  `${c.label} ${e.target.checked ? "on" : "off"} for ${u.username}`,
                                )
                              }
                              slotProps={{ input: { "aria-label": `${c.label} for ${u.username}` } }}
                            />
                          </span>
                        </Tooltip>
                      </TableCell>
                    );
                  })}
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </TableContainer>
      <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 1.5 }}>
        The CRM switches (All leads, CRM settings, Field phones, HR) also need CRM on, and Company / Personal clients
        need Finance on. Adding and removing users stays on the Users page.
      </Typography>
    </Box>
  );
}
