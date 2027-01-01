// Everything a role can allow, in one list: the role screens show it, the routes check it.
// A permission is "<row>.<action>", like "leads.delete".
//   can    the actions the row has: c r u d (one it doesn't have is a dash on the screen)
//   needs  what an action is no use without; every action needs its own row's read anyway
//   was    the older on/off switches that allowed it (fromSwitches)
//   only   "office": BuzingBee's own panel, "client": the CRM app; neither: both
const ACTIONS = { c: "create", r: "read", u: "update", d: "delete" };
const always = (key) => () => key;

const GROUPS = [
  {
    label: "Leads",
    only: "client",
    rows: [
      { key: "leads", label: "Leads", hint: "The leads given to them", can: "crud", was: (s, a) => (a === "delete" ? s.allLeads : s.crm) },
      { key: "everyone", label: "Everyone's leads", hint: "Not only their own", can: "r", needs: always("leads.read"), was: (s) => (s.client ? s.allLeads : s.crm) },
      { key: "assign", label: "Give leads to others", hint: "Change who a lead belongs to, ask someone to call", can: "u", needs: always("leads.update"), was: (s) => s.allLeads },
      { key: "import", label: "Leads from a file", hint: "Add many leads at once", can: "c", needs: always("leads.create"), was: (s) => s.crm },
      { key: "leadAds", label: "Meta leads", hint: "Leads from Facebook and Instagram ads. Update is connect or disconnect a Page", can: "ru", was: (s) => s.crmSettings },
      { key: "calls", label: "Everyone's calls", hint: "With recordings. Their own always show", can: "r", needs: always("leads.read"), was: (s) => s.allLeads },
      { key: "reports", label: "Analytics and reports", hint: "Leads, calls and won deals, by month and by person", can: "r", needs: always("leads.read"), was: (s) => s.crm && (!s.client || s.allLeads || !s.hr) },
      { key: "crmSettings", label: "Lead settings", hint: "Stages, fields, call outcomes, products, sources", can: "u", was: (s) => s.crmSettings },
    ],
  },
  {
    label: "Telecallers",
    only: "client",
    rows: [
      { key: "telecallers", label: "Telecallers", hint: "Their page, work and setup", can: "crud", was: (s) => s.hr },
      { key: "leaves", label: "Leaves", hint: "Update is approve or reject", can: "crud", needs: always("telecallers.read"), was: (s) => s.hr },
      {
        key: "salary",
        label: "Salary and slips",
        hint: "Create is paying a month, which makes its slip",
        can: "cru",
        needs: (a) => (a === "update" ? "telecallers.update" : "telecallers.read"),
        was: (s) => s.hr,
      },
      { key: "papers", label: "Aadhaar and papers", hint: "The files kept for a telecaller", can: "crd", needs: always("telecallers.read"), was: (s) => s.hr },
      { key: "devices", label: "Phones", hint: "Update is stop or start again", can: "rud", was: (s) => s.devices },
    ],
  },
  {
    label: "WhatsApp",
    only: "client",
    rows: [
      { key: "whatsapp", label: "WhatsApp number", hint: "Update is connect or disconnect it, and the message new leads get", can: "ru", was: (s) => s.crmSettings },
      { key: "templates", label: "Templates", hint: "Messages Meta has to approve first. Create is change too", can: "crd", needs: always("whatsapp.read"), was: (s) => s.crmSettings },
      {
        key: "messages",
        label: "Messages",
        hint: "Everyone's. Create is sending one, which Meta charges for",
        can: "cr",
        needs: (a) => (a === "create" ? "templates.read" : "whatsapp.read"),
        was: (s) => s.crmSettings,
      },
      { key: "campaigns", label: "Campaigns", hint: "One message to many leads, everyone's. Update is change, stop or start again", can: "crud", needs: (a) => (a === "create" || a === "update" ? "templates.read" : "whatsapp.read"), was: (s) => s.crmSettings },
    ],
  },
  {
    label: "Finance",
    only: "office",
    rows: [
      { key: "companyClients", label: "Company clients", hint: "The ones they added or look after", can: "crud", was: (s) => s.companyClients },
      { key: "personalClients", label: "Personal clients", hint: "Their own, private to them", can: "crud", was: (s) => s.personalClients },
      { key: "invoices", label: "Invoices", hint: "The ones they raised or look after", can: "crud", was: (s) => s.finance },
      { key: "payments", label: "Payments", hint: "Record or remove one on an invoice", can: "cd", needs: always("invoices.read"), was: (s) => s.finance },
      { key: "expenses", label: "Expenses", hint: "Their own, approved by the super admin. Update can cancel one", can: "cru", was: (s) => s.finance },
      { key: "wallet", label: "Wallet", hint: "Their own balance and entries", can: "r", was: (s) => s.finance },
    ],
  },
  {
    label: "Website",
    only: "office",
    rows: [
      { key: "enquiries", label: "Enquiries", hint: "What people wrote on the website", can: "rud", was: (s) => s.enquiries },
      { key: "blogs", label: "Blogs", hint: "Drafts and published", can: "crud", was: (s) => s.content },
      { key: "caseStudies", label: "Case studies", hint: "Drafts and published", can: "crud", was: (s) => s.content },
      { key: "traffic", label: "Website analytics", hint: "Visitors and pages", can: "r", was: (s) => s.analytics },
    ],
  },
  {
    label: "Team",
    rows: [
      { key: "users", label: "Users", hint: "Team members' names, emails and phones", can: "ru", only: "office", was: (s) => s.users },
      { key: "team", label: "Office people", hint: "Who signs in, and with which role", can: "crud", only: "client", was: (s) => s.users },
      { key: "roles", label: "Roles", hint: "Never more than they have themselves", can: "cud", only: "client", needs: always("team.read"), was: (s) => s.users },
    ],
  },
];

// [{ key: "leads.create", group, row, action, scopes: ["office", "client"], needs: ["leads.read"] }]
const ALL = GROUPS.flatMap((group) =>
  group.rows.flatMap((row) =>
    [...row.can].map((c) => {
      const action = ACTIONS[c];
      const only = row.only || group.only;
      return {
        key: `${row.key}.${action}`,
        group: group.label,
        row,
        action,
        scopes: only ? [only] : ["office", "client"],
        needs: [action !== "read" && row.can.includes("r") && `${row.key}.read`, row.needs?.(action)].filter(Boolean),
      };
    }),
  ),
);
const inScope = (scope) => ALL.filter((p) => p.scopes.includes(scope));
const EVERYTHING = ALL.map((p) => p.key);
const OFFICE = inScope("office").map((p) => p.key);
const CLIENT = inScope("client").map((p) => p.key);
// The phone app and the CRM's website: their own leads, calls and leaves
const TELECALLER = ["leads.create", "leads.read", "leads.update"];

const groupOf = Object.fromEntries(ALL.map((p) => [p.key, p.group]));
const isFinance = (key) => groupOf[key] === "Finance";

// What someone whose access was set with the older switches may do: exactly what they could
const fromSwitches = (switches) => {
  const s = { ...switches };
  // these never worked without the CRM or Finance switch
  for (const k of ["hr", "devices", "allLeads", "crmSettings"]) s[k] = Boolean(s[k] && s.crm);
  for (const k of ["companyClients", "personalClients"]) s[k] = Boolean(s[k] && s.finance);
  return inScope(s.client ? "client" : "office").filter((p) => p.row.was(s, p.action)).map((p) => p.key);
};

// A list from a role screen: known permissions only, with what each is no use without.
// Null when it isn't a list.
const clean = (value, scope) => {
  if (!Array.isArray(value)) return null;
  const known = Object.fromEntries(inScope(scope).map((p) => [p.key, p.needs]));
  const out = new Set(value.filter((k) => Object.hasOwn(known, k)));
  for (const key of out) for (const need of known[key]) out.add(need); // a Set also visits what is added meanwhile
  return EVERYTHING.filter((k) => out.has(k));
};

// The rows of the role screen
const menuFor = (scope) => {
  const mine = inScope(scope);
  return {
    groups: GROUPS.map((g) => ({
      label: g.label,
      rows: g.rows
        .map((r) => ({ key: r.key, label: r.label, hint: r.hint, actions: mine.filter((p) => p.row === r).map((p) => p.action) }))
        .filter((r) => r.actions.length),
    })).filter((g) => g.rows.length),
    needs: Object.fromEntries(mine.filter((p) => p.needs.length).map((p) => [p.key, p.needs])),
  };
};

module.exports = { EVERYTHING, OFFICE, CLIENT, TELECALLER, isFinance, fromSwitches, clean, menuFor };
