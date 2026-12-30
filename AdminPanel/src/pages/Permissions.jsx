import { useCallback, useEffect, useState } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import IconButton from "@mui/material/IconButton";
import MenuItem from "@mui/material/MenuItem";
import Select from "@mui/material/Select";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { Pencil, Plus, SlidersHorizontal, Trash2 } from "lucide-react";
import { adminAPI, portalHost } from "../services/api";
import { useFeedback } from "../components/Feedback";
import { LoadingState, PageHeader } from "../components/common";
import DataTable from "../components/DataTable";
import PermissionDialog from "../components/PermissionDialog";
import { allKeys, covered } from "../utils/permissions";

const PORTALS = [
  ["team", portalHost("team")],
  ["admin", portalHost("admin")],
];
const Heading = ({ title, text }) => (
  <Box>
    <Typography component="h2" variant="h6">
      {title}
    </Typography>
    <Typography color="text.secondary" sx={{ fontSize: 14 }}>
      {text}
    </Typography>
  </Box>
);
const Covers = ({ menu, permissions }) => {
  const all = covered(menu, permissions);
  if (permissions.length === allKeys(menu).length) return "Everything";
  return all.map((g) => (g.on === g.all ? g.label : `${g.label} (${g.on}/${g.all})`)).join(", ") || "Nothing";
};

export default function Permissions() {
  const { notify, confirm } = useFeedback();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [role, setRole] = useState(null); // the role being edited, {} for a new one
  const [person, setPerson] = useState(null); // whose own permissions are being edited
  const [saving, setSaving] = useState("");

  const load = useCallback(async () => {
    try {
      const [{ roles, menu }, users] = await Promise.all([adminAPI.roles(), adminAPI.listOffice()]);
      setData({ roles, menu, users });
    } catch (err) {
      setError(err.message || "Could not load the roles");
    }
  }, []);
  useEffect(() => {
    load();
  }, [load]);

  if (error) {
    return (
      <Box>
        <Alert severity="info">{error}</Alert>
      </Box>
    );
  }
  if (!data) return <LoadingState text="Loading roles..." />;
  const { roles, menu, users } = data;
  const permissionsOf = (u) => allKeys(menu).filter((k) => u.role === "super" || u.access?.[k]);

  const giveRole = async (user, roleId) => {
    const { name } = roles.find((r) => r.id === roleId);
    if (user.ownPermissions) {
      const ok = await confirm({
        title: `Make ${user.username} ${name}?`,
        message: `The permissions set only for ${user.username} are replaced by the ${name} role's.`,
        confirmLabel: "Change role",
      });
      if (!ok) return;
    }
    setSaving(user._id);
    try {
      await adminAPI.updateUser(user._id, { roleId });
      await load();
      notify(`${user.username} is now ${name}`, "success");
    } catch (err) {
      notify(err.message, "error");
    } finally {
      setSaving("");
    }
  };
  const removeRole = async (r) => {
    const ok = await confirm({
      title: `Delete the ${r.name} role?`,
      message: "Nobody has it, so nobody loses access.",
      confirmLabel: "Delete role",
    });
    if (!ok) return;
    try {
      await adminAPI.removeRole(r.id);
      await load();
      notify("Role deleted", "success");
    } catch (err) {
      notify(err.message, "error");
    }
  };
  const backToRole = async () => {
    try {
      await adminAPI.updateUser(person._id, { permissions: null });
      setPerson(null);
      await load();
      notify(`${person.username} has the role's permissions again`, "success");
    } catch (err) {
      notify(err.message, "error");
    }
  };

  return (
    <Box>
      <PageHeader
        actions={
          <Button variant="contained" startIcon={<Plus />} onClick={() => setRole({ permissions: [] })}>
            New role
          </Button>
        }
      />
      <Stack sx={{ gap: 2 }}>
        <DataTable
          rows={roles}
          getRowId={(r) => r.id}
          countLabel="roles"
          toolbar={<Heading title="Roles" text="A role decides what its people see and do. A change reaches them at once." />}
          empty={{ title: "No roles", text: "Make one with the button above." }}
          columns={[
            { key: "name", label: "Role", mobile: "title", value: (r) => r.name, render: (r) => <Box sx={{ fontWeight: 600 }}>{r.name}</Box> },
            { key: "covers", label: "Can use", render: (r) => <Covers menu={menu} permissions={r.permissions} /> },
            { key: "count", label: "Permissions", value: (r) => r.permissions.length, render: (r) => `${r.permissions.length}/${allKeys(menu).length}` },
            { key: "portal", label: "Signs in at", value: (r) => portalHost(r.portal) },
            { key: "people", label: "People", value: (r) => r.people, render: (r) => r.people || "Nobody yet" },
          ]}
          actions={(r) => (
            <>
              <IconButton size="small" aria-label={`Edit the ${r.name} role`} onClick={() => setRole(r)}>
                <Pencil />
              </IconButton>
              {/* a role someone has can't be deleted */}
              <IconButton size="small" color="error" aria-label={`Delete the ${r.name} role`} disabled={r.people > 0} onClick={() => removeRole(r)}>
                <Trash2 />
              </IconButton>
            </>
          )}
        />

        <DataTable
          rows={users}
          countLabel="people"
          toolbar={<Heading title="People" text="Give each person a role. If one person needs something different, change only theirs." />}
          columns={[
            {
              key: "username",
              label: "Name",
              mobile: "title",
              value: (u) => u.username,
              render: (u) => (
                <Box>
                  <Box sx={{ fontWeight: 600 }}>{u.username}</Box>
                  <Typography color="text.secondary" sx={{ fontSize: 13.5 }}>
                    {u.email}
                  </Typography>
                </Box>
              ),
            },
            {
              key: "role",
              label: "Role",
              value: (u) => u.officeRole?.name || u.role,
              render: (u) => {
                if (u.role === "super") return "Super admin";
                if (u.crmRole) return `${u.crmRole.name}, set in the CRM`;
                return (
                  <Select
                    size="small"
                    displayEmpty
                    value={u.officeRole?._id || ""}
                    disabled={saving === u._id}
                    onChange={(e) => giveRole(u, e.target.value)}
                    renderValue={(id) => roles.find((r) => r.id === id)?.name || "No role yet"}
                    inputProps={{ "aria-label": `Role of ${u.username}` }}
                    sx={{ minWidth: 160, textAlign: "left" }}
                  >
                    {roles.map((r) => (
                      <MenuItem key={r.id} value={r.id}>
                        {r.name}
                      </MenuItem>
                    ))}
                  </Select>
                );
              },
            },
            {
              key: "covers",
              label: "Can use",
              render: (u) => (
                <>
                  <Covers menu={menu} permissions={permissionsOf(u)} />
                  {u.ownPermissions && <Chip size="small" color="secondary" label="Only theirs" sx={{ ml: 1 }} />}
                </>
              ),
            },
            { key: "count", label: "Permissions", value: (u) => permissionsOf(u).length, render: (u) => `${permissionsOf(u).length}/${allKeys(menu).length}` },
            { key: "portal", label: "Signs in at", value: (u) => portalHost(u.role) },
          ]}
          actions={(u) =>
            u.role !== "super" &&
            !u.crmRole && (
              <Button size="small" variant="outlined" startIcon={<SlidersHorizontal />} onClick={() => setPerson(u)} aria-label={`Change what ${u.username} can do`}>
                Change
              </Button>
            )
          }
        />
      </Stack>
      <Typography color="text.secondary" sx={{ fontSize: 14, mt: 1.5 }}>
        Only the super admin can approve expenses, see loans and the company wallet, change company settings, manage CRM clients and change roles.
        Telecallers use the phone app only, so they are not listed here.
      </Typography>

      {role && (
        <PermissionDialog
          title={role.id ? "Edit role" : "New role"}
          text="A role decides what someone sees in the panel and what they can do there. You can change it at any time."
          role={role}
          portals={PORTALS}
          menu={menu}
          save={role.id ? "Save role" : "Create role"}
          onSave={async (form) => {
            await adminAPI.saveRole(role.id, form);
            await load();
            notify(role.id ? "Role saved" : "Role created", "success");
          }}
          onClose={() => setRole(null)}
        />
      )}
      {person && (
        <PermissionDialog
          title={`What ${person.username} can do`}
          text={`This changes only ${person.username}.${person.officeRole ? ` Others with the ${person.officeRole.name} role stay as they are.` : ""}`}
          role={{ permissions: permissionsOf(person) }}
          menu={menu}
          save="Save"
          extra={
            person.ownPermissions &&
            person.officeRole && (
              <Button color="secondary" onClick={backToRole}>
                Use the role&apos;s
              </Button>
            )
          }
          onSave={async ({ permissions }) => {
            await adminAPI.updateUser(person._id, { permissions });
            await load();
            notify(`Saved for ${person.username}`, "success");
          }}
          onClose={() => setPerson(null)}
        />
      )}
    </Box>
  );
}
