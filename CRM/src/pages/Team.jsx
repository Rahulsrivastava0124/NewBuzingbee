import { useCallback, useEffect, useState } from "react";
import { Link as RouterLink, useNavigate, useOutletContext, useSearchParams } from "react-router-dom";
import Alert from "@mui/material/Alert";
import Avatar from "@mui/material/Avatar";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import IconButton from "@mui/material/IconButton";
import Link from "@mui/material/Link";
import MenuItem from "@mui/material/MenuItem";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import { CalendarClock, Pencil, Plus, ShieldCheck, Target, Trash2, UsersRound } from "lucide-react";
import { crmAPI, hasAccess, portalHost } from "../services/api";
import { useFeedback } from "../components/Feedback";
import { LoadingState, SummaryCard, SummaryRow, WhatsAppIcon } from "../components/common";
import DataTable from "../components/DataTable";
import PermissionDialog from "../components/PermissionDialog";
import { FormDialog } from "../components/parts";
import { allKeys, covered } from "../utils/permissions";
import { count, waLink } from "../utils/plan";
import { prettyPhone } from "./crm/labels";

const where = (portal) => portalHost(portal === "admin" ? "admin.crm" : "team.crm");
const plain = (n) => n.toLocaleString("en-IN");
const invite = (person, portal, company) =>
  [
    `Hi ${person.name}, your CRM login for ${company} is ready.`,
    "",
    `Sign in: ${window.location.protocol}//${where(portal)}`,
    "Enter this mobile number and you will get a code on WhatsApp. There is no password to remember.",
  ].join("\n");

// What a role lets its people use: "Leads 7/10" is seven of the ten things there are in Leads
const Covers = ({ menu, permissions }) => (
  <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.75, justifyContent: { xs: "flex-end", sm: "flex-start" } }}>
    {permissions.length === allKeys(menu).length ? (
      <Chip size="small" color="success" label="Everything" />
    ) : (
      covered(menu, permissions).map((g) => <Chip key={g.label} size="small" label={g.on === g.all ? g.label : `${g.label} ${g.on}/${g.all}`} />)
    )}
  </Box>
);

function RowButton({ label, ...props }) {
  const button = <IconButton size="small" aria-label={label} {...props} />;
  // one that is off tells nobody the mouse is on it: the span does
  return <Tooltip title={label}>{props.disabled ? <span>{button}</span> : button}</Tooltip>;
}

function Person({ person, roles, menu, onClose, onDone }) {
  const [form, setForm] = useState({ name: person.name || "", email: person.email || "", phone: person.phone || "", roleId: person.roleId || "" });
  const [fields, setFields] = useState({});
  const set = (k) => (e) => {
    setForm({ ...form, [k]: e.target.value });
    setFields({ ...fields, [k]: undefined });
  };
  const bind = (k) => ({ value: form[k], onChange: set(k), error: Boolean(fields[k]), helperText: fields[k], required: true });
  const role = roles.find((r) => r.id === form.roleId);
  return (
    <FormDialog
      title={person.id ? `Edit ${person.name}` : "Add a person"}
      save={person.id ? "Save" : "Add person"}
      onClose={onClose}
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
        <Stack spacing={1} sx={{ p: 2, borderRadius: 1.5, bgcolor: "action.hover", alignItems: "flex-start" }}>
          <Covers menu={menu} permissions={role.permissions} />
          <Typography color="text.secondary" sx={{ fontSize: 14 }}>
            Signs in at {where(role.portal)} with a code on WhatsApp or email.
          </Typography>
        </Stack>
      )}
    </FormDialog>
  );
}

function Role({ role, menu, me, onClose, onDone }) {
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
      onSave={async (form) => {
        await crmAPI.saveRole(role.id, form);
        await onDone(role.id ? "Role saved" : "Role created");
      }}
    />
  );
}

// A company's office people and what each may do. Telecallers are on their own page.
export default function Team() {
  const { admin: me } = useOutletContext();
  const { confirm, notify } = useFeedback();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const tab = params.get("tab") === "roles" ? "roles" : "people";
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
  const { roles, office, menu } = data;
  const people = data.people.map((p) => ({ ...p, portal: roles.find((r) => r.id === p.roleId)?.portal }));
  const having = (r) => people.filter((p) => p.roleId === r.id);
  const may = (permission) => hasAccess(me, permission);
  const left = office.max == null ? null : Math.max(0, office.max - office.used);
  const works = people.some((p) => p.leads); // only for someone who sees everyone's leads
  const sum = (k) => people.reduce((n, p) => n + p.leads[k], 0);
  const done = async (message) => {
    await load();
    notify(message, "success");
  };

  const add = async () => {
    if (left !== 0) return setPerson({});
    const text = `Your plan has ${count(office.max, "office login")} and all are in use. Remove someone to add another person`;
    if (!me.isOwner) return notify(`${text}.`, "info");
    const see = await confirm({ title: "All office logins are in use", message: `${text}, or talk to BuzingBee for more.`, confirmLabel: "See your plan", destructive: false });
    return see && navigate("/dashboard/plan");
  };
  const removing = async (options, remove) => {
    if (!(await confirm(options))) return;
    try {
      await done(await remove());
    } catch (e) {
      notify(e.message, "error");
    }
  };
  const removePerson = (p) =>
    removing({ title: `Remove ${p.name}?`, message: "They are signed out at once and can't sign in again. Their leads move to you.", confirmLabel: "Remove" }, async () => {
      const { movedLeads } = await crmAPI.removePerson(p.id);
      return movedLeads ? `Removed. ${count(movedLeads, "lead")} moved to you.` : "Removed";
    });
  const removeRole = (r) =>
    removing({ title: `Delete the ${r.name} role?`, message: "Nobody has it, so nobody loses access.", confirmLabel: "Delete role" }, async () => {
      await crmAPI.removeRole(r.id);
      return "Role deleted";
    });

  const peopleColumns = [
    {
      key: "name",
      label: "Name",
      mobile: "title",
      value: (p) => p.name,
      render: (p) => (
        <Stack direction="row" spacing={1.5} sx={{ alignItems: "center" }}>
          <Avatar sx={{ width: 34, height: 34, fontSize: 14, fontWeight: 600, bgcolor: p.isOwner ? "primary.main" : "action.selected", color: "text.primary" }}>
            {p.name.charAt(0).toUpperCase()}
          </Avatar>
          <Typography variant="body2" noWrap sx={{ fontWeight: 600 }}>
            {p.name}
            {p.me && (
              <Box component="span" sx={{ fontWeight: 400, color: "text.secondary" }}>
                {" "}
                (you)
              </Box>
            )}
          </Typography>
        </Stack>
      ),
    },
    { key: "role", label: "Role", value: (p) => p.role, render: (p) => <Chip size="small" color={p.isOwner ? "primary" : "default"} label={p.role} /> },
    { key: "phone", label: "Mobile", value: (p) => p.phone || "", render: (p) => (p.phone ? <Box component="span" sx={{ whiteSpace: "nowrap" }}>{prettyPhone(p.phone)}</Box> : "—") },
    { key: "email", label: "Email", value: (p) => p.email || "" },
    works && {
      key: "open",
      label: "Open leads",
      align: "right",
      value: (p) => p.leads.open,
      render: (p) =>
        p.leads.open ? (
          <Link component={RouterLink} to={`/dashboard/crm/leads?view=open&owner=${p.id}`} aria-label={`${p.name}'s ${count(p.leads.open, "open lead")}`} sx={{ fontWeight: 600 }}>
            {plain(p.leads.open)}
          </Link>
        ) : (
          0
        ),
    },
    works && {
      key: "late",
      label: "Late follow-ups",
      align: "right",
      value: (p) => p.leads.late,
      render: (p) => (
        <Box component="span" sx={p.leads.late ? { fontWeight: 600, color: "error.main" } : undefined}>
          {plain(p.leads.late)}
        </Box>
      ),
    },
  ].filter(Boolean);
  const roleColumns = [
    { key: "name", label: "Role", mobile: "title", value: (r) => r.name, render: (r) => <Typography variant="body2" noWrap sx={{ fontWeight: 600 }}>{r.name}</Typography> },
    { key: "permissions", label: "Can use", value: (r) => r.permissions.length, render: (r) => <Covers menu={menu} permissions={r.permissions} /> },
    { key: "portal", label: "Signs in at", value: (r) => where(r.portal) },
    {
      key: "people",
      label: "People",
      value: (r) => r.people,
      render: (r) =>
        having(r)
          .map((p) => p.name)
          .join(", ") || (
          <Box component="span" sx={{ color: "text.secondary" }}>
            Nobody yet
          </Box>
        ),
    },
  ];
  const idle = roles.filter((r) => !r.people).length;

  return (
    <Box>
      <Stack direction="row" sx={{ flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 1.5, mb: 1.5 }}>
        <ToggleButtonGroup
          exclusive
          value={tab}
          onChange={(_, v) => v && setParams(v === "roles" ? { tab: v } : {}, { replace: true })}
          aria-label="Team"
          sx={{ width: { xs: "100%", sm: "auto" }, "& button": { flex: { xs: 1, sm: "none" }, px: 2 } }}
        >
          <ToggleButton value="people">People</ToggleButton>
          <ToggleButton value="roles">Roles</ToggleButton>
        </ToggleButtonGroup>
        {tab === "people"
          ? may("team.create") && (
              <Button variant="contained" startIcon={<Plus />} onClick={add} sx={{ minHeight: 40, width: { xs: "100%", sm: "auto" } }}>
                Add person
              </Button>
            )
          : may("roles.create") && (
              <Button variant="contained" startIcon={<Plus />} onClick={() => setRole({ permissions: [] })} sx={{ minHeight: 40, width: { xs: "100%", sm: "auto" } }}>
                New role
              </Button>
            )}
      </Stack>
      <SummaryRow>
        <SummaryCard
          tone="violet"
          icon={<UsersRound />}
          label="Office logins"
          value={left == null ? office.used : `${office.used} of ${office.max}`}
          sub={left == null ? null : left ? `${left} left` : "All in use"}
        />
        <SummaryCard tone="blue" icon={<ShieldCheck />} label="Roles" value={roles.length} sub={idle ? `${idle} not in use` : null} />
        {works && <SummaryCard tone="amber" icon={<Target />} label="Open leads" value={plain(sum("open"))} sub="With office people" />}
        {works && <SummaryCard tone="red" icon={<CalendarClock />} label="Late follow-ups" value={plain(sum("late"))} sub="Due before today" />}
      </SummaryRow>

      {tab === "people" ? (
        <DataTable
          key="people"
          rows={people}
          columns={peopleColumns}
          getRowId={(p) => p.id}
          minWidth={works ? 900 : 760}
          countLabel="people"
          actions={(p) =>
            p.canEdit && (
              <>
                {p.portal && p.phone && (
                  <RowButton
                    label={`Send ${p.name} the sign-in link on WhatsApp`}
                    component="a"
                    href={waLink(p.phone, invite(p, p.portal, me.company?.name))}
                    target="_blank"
                    rel="noopener noreferrer"
                    sx={{ color: "#059669" }}
                  >
                    <WhatsAppIcon size={17} />
                  </RowButton>
                )}
                {may("team.update") && (
                  <RowButton label={`Edit ${p.name}`} onClick={() => setPerson(p)}>
                    <Pencil size={16} />
                  </RowButton>
                )}
                {may("team.delete") && (
                  <RowButton label={`Remove ${p.name}`} color="error" onClick={() => removePerson(p)}>
                    <Trash2 size={16} />
                  </RowButton>
                )}
              </>
            )
          }
        />
      ) : (
        <DataTable
          key="roles"
          rows={roles}
          columns={roleColumns}
          getRowId={(r) => r.id}
          minWidth={760}
          countLabel="roles"
          empty={{ icon: <ShieldCheck />, title: "No roles yet", text: "A role decides what its people can see and do. Make one, then add people to it." }}
          actions={(r) =>
            r.canEdit && (
              <>
                {may("roles.update") && (
                  <RowButton label={`Edit the ${r.name} role`} onClick={() => setRole(r)}>
                    <Pencil size={16} />
                  </RowButton>
                )}
                {may("roles.delete") && (
                  <RowButton label={r.people ? "Give its people another role first" : `Delete the ${r.name} role`} color="error" disabled={r.people > 0} onClick={() => removeRole(r)}>
                    <Trash2 size={16} />
                  </RowButton>
                )}
              </>
            )
          }
        />
      )}
      {person && <Person person={person} menu={menu} roles={roles.filter((r) => r.canEdit || r.id === person.roleId)} onClose={() => setPerson(null)} onDone={done} />}
      {role && <Role role={role} menu={menu} me={me} onClose={() => setRole(null)} onDone={done} />}
    </Box>
  );
}
