import { useCallback, useEffect, useState } from "react";
import { useOutletContext } from "react-router-dom";
import Alert from "@mui/material/Alert";
import Avatar from "@mui/material/Avatar";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import IconButton from "@mui/material/IconButton";
import MenuItem from "@mui/material/MenuItem";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { Pencil, Plus } from "lucide-react";
import { crmAPI, hasAccess, portalHost } from "../services/api";
import { useFeedback } from "../components/Feedback";
import { LoadingState, PageHeader } from "../components/common";
import PermissionDialog from "../components/PermissionDialog";
import { FormDialog, Panel } from "../components/parts";
import { allKeys, covered } from "../utils/permissions";
import { count } from "../utils/plan";

const summary = (menu, permissions) => {
  if (permissions.length === allKeys(menu).length) return "Everything";
  return covered(menu, permissions).map((g) => (g.on === g.all ? g.label : `${g.label} (${g.on}/${g.all})`)).join(", ");
};
const where = (portal) => portalHost(portal === "admin" ? "admin.crm" : "team.crm");

function Person({ person, roles, menu, canRemove, onClose, onDone }) {
  const { confirm, notify } = useFeedback();
  const [form, setForm] = useState({ name: person.name || "", email: person.email || "", phone: person.phone || "", roleId: person.roleId || "" });
  const [fields, setFields] = useState({});
  const set = (k) => (e) => {
    setForm({ ...form, [k]: e.target.value });
    setFields({ ...fields, [k]: undefined });
  };
  const bind = (k) => ({ value: form[k], onChange: set(k), error: Boolean(fields[k]), helperText: fields[k], required: true });
  const role = roles.find((r) => r.id === form.roleId);
  const remove = async () => {
    const ok = await confirm({
      title: `Remove ${person.name}?`,
      message: "They are signed out at once and can't sign in again. Their leads move to you.",
      confirmLabel: "Remove",
    });
    if (!ok) return;
    try {
      const res = await crmAPI.removePerson(person.id);
      onClose();
      await onDone(res.movedLeads ? `Removed. ${count(res.movedLeads, "lead")} moved to you.` : "Removed");
    } catch (e) {
      notify(e.message, "error");
    }
  };
  return (
    <FormDialog
      title={person.id ? person.name : "Add a person"}
      save={person.id ? "Save" : "Add person"}
      onClose={onClose}
      extra={
        person.id &&
        canRemove && (
          <Button color="error" onClick={remove}>
            Remove
          </Button>
        )
      }
      onSave={async () => {
        try {
          await crmAPI.savePerson(person.id, form);
        } catch (e) {
          setFields(e.data?.fields || {});
          throw e;
        }
        await onDone(person.id ? "Saved" : `${form.name.trim()} can sign in now`);
      }}
    >
      <TextField label="Name" autoFocus={!person.id} {...bind("name")} />
      <TextField label="Mobile number" type="tel" {...bind("phone")} />
      <TextField label="Email" type="email" {...bind("email")} />
      <TextField select label="Role" {...bind("roleId")}>
        {roles.map((r) => (
          <MenuItem key={r.id} value={r.id}>
            {r.name}
          </MenuItem>
        ))}
      </TextField>
      {role && (
        <Typography color="text.secondary" sx={{ fontSize: 14.5 }}>
          Can use: {summary(menu, role.permissions)}. Signs in at {where(role.portal)} with a code on WhatsApp or email.
        </Typography>
      )}
    </FormDialog>
  );
}

function Role({ role, menu, me, onClose, onDone }) {
  const { confirm, notify } = useFeedback();
  const remove = async () => {
    if (!(await confirm({ title: `Delete the ${role.name} role?`, message: "Nobody has it, so nobody loses access.", confirmLabel: "Delete role" }))) return;
    try {
      await crmAPI.removeRole(role.id);
      onClose();
      await onDone("Role deleted");
    } catch (e) {
      notify(e.message, "error");
    }
  };
  return (
    <PermissionDialog
      title={role.id ? "Edit role" : "New role"}
      text="A role decides what someone sees in the CRM and what they can do there. You can change it at any time."
      role={role}
      portals={["team", "admin"].map((p) => [p, where(p)])}
      menu={menu}
      may={(permission) => hasAccess(me, permission)}
      save={role.id ? "Save role" : "Create role"}
      onClose={onClose}
      extra={
        role.id &&
        !role.people &&
        hasAccess(me, "roles.delete") && (
          <Button color="error" onClick={remove}>
            Delete role
          </Button>
        )
      }
      onSave={async (form) => {
        await crmAPI.saveRole(role.id, form);
        await onDone(role.id ? "Role saved" : "Role created");
      }}
    />
  );
}

const rowSx = { alignItems: "center", gap: 2, py: 1.75, borderTop: 1, borderColor: "divider" };

// A company's office people and what each may do. Telecallers are on their own page.
export default function Team() {
  const { admin: me } = useOutletContext();
  const { notify } = useFeedback();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [person, setPerson] = useState(null);
  const [role, setRole] = useState(null);
  const load = useCallback(() => crmAPI.team().then(setData, (e) => setError(e.message)), []);
  useEffect(() => {
    load();
  }, [load]);

  if (error) return <Alert severity="error">{error}</Alert>;
  if (!data) return <LoadingState text="Loading your team..." />;
  const { people, roles, office, menu } = data;
  const full = office.max != null && office.used >= office.max;
  const done = async (message) => {
    await load();
    notify(message, "success");
  };

  return (
    <Box>
      <PageHeader
        subtitle={office.max == null ? "The people in your office who use the CRM." : `${office.used} of ${office.max} office logins used.`}
        actions={
          hasAccess(me, "team.create") && (
            <Button variant="contained" startIcon={<Plus />} disabled={full} onClick={() => setPerson({})}>
              Add person
            </Button>
          )
        }
      />
      {full && (
        <Alert severity="info" sx={{ mb: 1.5 }}>
          Your plan&apos;s {office.max} office logins are all in use. Remove someone to add another person.
        </Alert>
      )}
      <Box sx={{ display: "grid", gap: 1.5, gridTemplateColumns: { lg: "repeat(2, minmax(0, 1fr))" }, alignItems: "start" }}>
        <Panel title="People" sx={{ pb: "8px !important" }}>
          {people.map((p) => (
            <Stack key={p.id} direction="row" sx={rowSx}>
              <Avatar sx={{ width: 40, height: 40, fontSize: 16, fontWeight: 600, bgcolor: p.isOwner ? "primary.main" : "action.hover", color: "text.primary" }}>
                {p.name.charAt(0).toUpperCase()}
              </Avatar>
              <Box sx={{ minWidth: 0, flex: 1 }}>
                <Typography noWrap sx={{ fontWeight: 600 }}>
                  {p.name}
                  {p.me && (
                    <Box component="span" sx={{ fontWeight: 400, color: "text.secondary" }}>
                      {" "}
                      (you)
                    </Box>
                  )}
                </Typography>
                <Typography noWrap color="text.secondary" sx={{ fontSize: 14 }}>
                  {p.phone || p.email}
                </Typography>
              </Box>
              <Typography sx={{ fontSize: 14.5, flexShrink: 0 }}>{p.role}</Typography>
              <Box sx={{ width: 40, flexShrink: 0 }}>
                {p.canEdit && hasAccess(me, "team.update") && (
                  <IconButton onClick={() => setPerson(p)} aria-label={`Edit ${p.name}`}>
                    <Pencil size={17} />
                  </IconButton>
                )}
              </Box>
            </Stack>
          ))}
        </Panel>

        <Panel
          title="Roles"
          hint="A role decides what its people can see and do."
          sx={{ pb: "8px !important" }}
          action={
            hasAccess(me, "roles.create") && (
              <Button variant="outlined" startIcon={<Plus />} onClick={() => setRole({ permissions: [] })}>
                New role
              </Button>
            )
          }
        >
          {roles.map((r) => (
            <Stack key={r.id} direction="row" sx={rowSx}>
              <Box sx={{ minWidth: 0, flex: 1 }}>
                <Typography sx={{ fontWeight: 600 }}>{r.name}</Typography>
                <Typography color="text.secondary" sx={{ fontSize: 14 }}>
                  {summary(menu, r.permissions)}
                </Typography>
              </Box>
              <Typography color="text.secondary" sx={{ fontSize: 14, flexShrink: 0 }}>
                {r.people ? `${r.people} ${r.people === 1 ? "person" : "people"}` : "Nobody yet"}
              </Typography>
              <Box sx={{ width: 40, flexShrink: 0 }}>
                {r.canEdit && hasAccess(me, "roles.update") && (
                  <IconButton onClick={() => setRole(r)} aria-label={`Edit the ${r.name} role`}>
                    <Pencil size={17} />
                  </IconButton>
                )}
              </Box>
            </Stack>
          ))}
        </Panel>
      </Box>
      {person && <Person person={person} menu={menu} canRemove={hasAccess(me, "team.delete")} roles={roles.filter((r) => r.canEdit || r.id === person.roleId)} onClose={() => setPerson(null)} onDone={done} />}
      {role && <Role role={role} menu={menu} me={me} onClose={() => setRole(null)} onDone={done} />}
    </Box>
  );
}
