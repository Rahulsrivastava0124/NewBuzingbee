import { useCallback, useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import ButtonBase from "@mui/material/ButtonBase";
import CircularProgress from "@mui/material/CircularProgress";
import Checkbox from "@mui/material/Checkbox";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import IconButton from "@mui/material/IconButton";
import ListItemIcon from "@mui/material/ListItemIcon";
import ListItemText from "@mui/material/ListItemText";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import {
  Archive,
  CalendarClock,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Columns3,
  Download,
  FileSpreadsheet,
  Kanban,
  Layers,
  Phone,
  PhoneCall,
  Plus,
  Table2,
  Target,
  Trash2,
  Upload,
  UserCheck,
  X,
} from "lucide-react";
import { adminAPI, hasAccess, leadAPI } from "../../services/api";
import { useKeepFresh } from "../../services/useKeepFresh";
import { useFeedback } from "../../components/Feedback";
import useMay from "../../utils/useMay";
import useDialOnPhone from "./useDialOnPhone";
import { LoadingState, SearchField, WhatsAppIcon } from "../../components/common";
import { dueLabel, fmtDate } from "../finance/format";
import LeadForm from "./LeadForm";
import LeadPanel from "./LeadPanel";
import PipelineBoard from "./PipelineBoard";
import { dealValue, stageColor } from "./pipelineStages";
import QuickLead from "./QuickLead";
import LeadTable, { DEFAULT_COLUMNS, NAME_SORT, columnsFor } from "./LeadTable";
import StagePill from "./StagePill";
import ImportLeadsDialog from "./LeadImport";
import { exportLeads } from "./leadCsv";
import { ACTIVITY_TYPES, TEMPERATURES, fmtDateTime } from "./labels";
import FollowUpPicker from "./FollowUpPicker";
import { useLeadOptions } from "./useLeadOptions";
import LeadMarks from "./LeadMarks";

const INK = "#111827";
const PER_PAGE = [25, 50, 100];
const COLUMNS_KEY = "crm.leadColumns.v5"; // v5: contact person off by default
const PER_PAGE_KEY = "crm.leadsPerPage";
const stored = (key, fallback, ok) => {
  try {
    const v = JSON.parse(localStorage.getItem(key));
    return ok(v) ? v : fallback;
  } catch {
    return fallback;
  }
};
const store = (key, v) => {
  try {
    localStorage.setItem(key, JSON.stringify(v));
  } catch {
    // private mode: the choice just isn't remembered
  }
};

const TEMP_DOT = { hot: "#dc2626", warm: "#f59e0b", cold: "#3b82f6", "not-qualified": "#9ca3af" };
const TEMP_RANK = { hot: 0, warm: 1, cold: 2, "not-qualified": 3 };

const TARGET_ROWS = [
  ["prospects", "New prospects researched"],
  ["outreach", "First outreach attempts"],
  ["conversations", "Meaningful conversations"],
  ["qualified", "Qualified leads"],
  ["meetings", "Meetings booked"],
  ["proposals", "Proposals sent", "2–4"],
  ["followUps", "Follow-ups due completed", "100%"],
];

const digits = (phone = "") => phone.replace(/\D/g, "");
const prettyPhone = (phone = "") => {
  const d = digits(phone).replace(/^91(?=\d{10}$)/, "");
  return d.length === 10 ? `${d.slice(0, 5)} ${d.slice(5)}` : phone;
};
const whatsappLink = (phone = "") => {
  const d = digits(phone);
  return `https://wa.me/${d.length === 10 ? `91${d}` : d}`;
};
const ago = (date) => {
  const days = Math.floor((Date.now() - new Date(date)) / 86400000);
  if (days < 1) return "today";
  if (days === 1) return "yesterday";
  return days < 30 ? `${days} days ago` : fmtDate(date);
};

const isClosed = (l) => l.stage === "won" || l.stage === "lost" || l.temperature === "not-qualified" || l.doNotContact;
const endOfToday = () => {
  const d = new Date();
  d.setHours(23, 59, 59, 999);
  return d;
};
const dueBy = (l, end) => !isClosed(l) && l.nextFollowUpAt && new Date(l.nextFollowUpAt) <= end;
const byFollowUp = (a, b) =>
  (a.nextFollowUpAt ? new Date(a.nextFollowUpAt) : Infinity) - (b.nextFollowUpAt ? new Date(b.nextFollowUpAt) : Infinity) ||
  TEMP_RANK[a.temperature] - TEMP_RANK[b.temperature];

// New leads (the ones with the fire) come before all others, the latest on top
const isNew = (l) => l.stage === "new" && !isClosed(l);
const newFirst = (a, b) => isNew(b) - isNew(a) || (isNew(a) && new Date(b.createdAt) - new Date(a.createdAt)) || byFollowUp(a, b);

// The caller's views. "To call today" is the working queue: new, then overdue, then hottest.
// Each has its own colour (accent for the icon and underline, a tint for the count)
const TABS = [
  {
    key: "today",
    label: "To call today",
    icon: PhoneCall,
    tone: { accent: "#ffc903", fg: "#92400e", bg: "#fef3c7" },
    test: (l, end) => dueBy(l, end),
    sort: newFirst,
  },
  {
    key: "upcoming",
    label: "Upcoming",
    icon: CalendarClock,
    tone: { accent: "#3b82f6", fg: "#1e40af", bg: "#dbeafe" },
    test: (l, end) => !isClosed(l) && !dueBy(l, end),
    sort: newFirst,
  },
  {
    key: "open",
    label: "All open",
    icon: Layers,
    tone: { accent: "#10b981", fg: "#065f46", bg: "#d1fae5" },
    test: (l) => !isClosed(l),
    sort: newFirst,
  },
  {
    key: "closed",
    label: "Closed",
    icon: Archive,
    tone: { accent: "#6b7280", fg: "#374151", bg: "#e5e7eb" },
    test: (l) => isClosed(l),
    sort: (a, b) => new Date(b.updatedAt) - new Date(a.updatedAt),
  },
];

function WeeklyTargets({ owner }) {
  const [data, setData] = useState(null);
  useEffect(() => {
    leadAPI
      .weekly({ owner })
      .then(setData)
      .catch(() => setData(null));
  }, [owner]);
  if (!data) return null;
  const { week, targets } = data;
  return (
    <Paper sx={{ p: { xs: 2, md: 3 }, border: 0, borderTop: 1, borderColor: "divider", borderRadius: 0 }}>
      <Stack direction="row" spacing={1} sx={{ alignItems: "baseline", mb: 2 }}>
        <Typography variant="h6">This week</Typography>
        <Typography variant="body2" color="text.secondary">
          since {fmtDate(week.from)}
        </Typography>
      </Stack>
      {/* One card per target: a ring shows how far along the week's goal is */}
      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr 1fr", sm: "repeat(auto-fill, minmax(210px, 1fr))" }, gap: { xs: 1.5, md: 2 } }}>
        {TARGET_ROWS.map(([key, label, goalText]) => {
          const value = week[key];
          const goal = targets[key];
          const isPct = key === "followUps";
          const pct = Math.min(100, isPct ? value : goal ? (value / goal) * 100 : 0);
          const done = pct >= 100;
          return (
            <Box
              key={key}
              sx={{
                display: "flex",
                alignItems: "center",
                gap: 1.75,
                p: { xs: 1.5, md: 2 },
                border: 1,
                borderColor: "divider",
                borderRadius: 1.5,
                minWidth: 0,
                flexDirection: { xs: "column", sm: "row" },
                textAlign: { xs: "center", sm: "left" },
              }}
            >
              <Box sx={{ position: "relative", width: 64, height: 64, flex: "none" }}>
                <CircularProgress variant="determinate" value={100} size={64} thickness={5} sx={{ color: "#f6f5fa", position: "absolute", inset: 0 }} />
                <CircularProgress
                  variant="determinate"
                  value={pct}
                  size={64}
                  thickness={5}
                  color={done ? "success" : "primary"}
                  sx={{ position: "absolute", inset: 0, "& .MuiCircularProgress-circle": { strokeLinecap: "round" } }}
                  aria-label={`${label}: ${Math.round(pct)}%`}
                />
                <Typography
                  component="span"
                  sx={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", fontSize: 13.5, fontWeight: 700 }}
                >
                  {Math.round(pct)}%
                </Typography>
              </Box>
              <Box sx={{ minWidth: 0 }}>
                <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.3 }}>
                  {label}
                </Typography>
                <Typography sx={{ fontWeight: 700, fontSize: 18, mt: 0.25 }}>
                  {isPct ? `${value}%` : value}
                  <Box component="span" sx={{ color: "text.secondary", fontWeight: 400, fontSize: 13.5 }}>
                    {" "}
                    of {goalText || goal}
                  </Box>
                </Typography>
                {isPct && (
                  <Typography variant="caption" color="text.secondary">
                    {week.followUpsDone} done, {week.followUpsOverdue} overdue
                  </Typography>
                )}
              </Box>
            </Box>
          );
        })}
      </Box>
    </Paper>
  );
}

// Phones and tablets (below lg): one card per lead
function LeadRow({ lead, onOpen }) {
  const last = lead.activities?.[lead.activities.length - 1];
  const due = lead.nextFollowUpAt ? dueLabel(lead.nextFollowUpAt) : "";
  const late = /overdue/i.test(due);
  const today = /today/i.test(due);
  const stop = (e) => e.stopPropagation();
  const dial = useDialOnPhone();
  return (
    <Box
      component="li"
      role="link"
      tabIndex={0}
      onClick={onOpen}
      onKeyDown={(e) => e.key === "Enter" && onOpen()}
      sx={{
        display: "grid",
        // phone: one under the other; tablet: name and number, with the stage and last activity below
        gridTemplateColumns: { xs: "minmax(0, 1fr) auto", sm: "250px minmax(0, 1fr) auto" },
        gap: 1,
        alignItems: "center",
        px: 2,
        py: 1.75,
        cursor: "pointer",
        borderTop: 1,
        borderColor: "divider",
        "&:first-of-type": { borderTop: 0 },
        "&:hover": { bgcolor: "#fbfaff" },
        "&:focus-visible": { outline: "2px solid", outlineColor: "primary.main", outlineOffset: -2 },
      }}
    >
      {/* Who */}
      <Stack direction="row" spacing={1.5} sx={{ alignItems: "center", minWidth: 0, gridColumn: { sm: "1 / 3" } }}>
        <Tooltip title={TEMPERATURES[lead.temperature]}>
          <Box
            aria-label={TEMPERATURES[lead.temperature]}
            sx={{ width: 10, height: 10, borderRadius: "50%", flexShrink: 0, bgcolor: TEMP_DOT[lead.temperature] }}
          />
        </Tooltip>
        <Box sx={{ minWidth: 0 }}>
          <Stack direction="row" sx={{ alignItems: "center", gap: 0.75 }}>
            <Typography sx={{ fontWeight: 600 }} noWrap>
              {lead.businessName}
            </Typography>
            <LeadMarks lead={lead} />
          </Stack>
          <Typography variant="body2" color="text.secondary" noWrap>
            {[lead.contactPerson, lead.industry, lead.owner?.username && `owned by ${lead.owner.username}`]
              .filter(Boolean)
              .join(", ")}
          </Typography>
        </Box>
      </Stack>

      {/* Reach them: one tap, without opening the lead */}
      <Stack direction="row" spacing={0.5} sx={{ alignItems: "center", gridRow: 1, gridColumn: { xs: 2, sm: 3 } }}>
        {lead.phone && !lead.doNotContact ? (
          <>
            <Typography sx={{ fontWeight: 600, mr: 0.5, display: { xs: "none", sm: "block" }, whiteSpace: "nowrap" }}>
              {prettyPhone(lead.phone)}
            </Typography>
            <Tooltip title={`Call ${prettyPhone(lead.phone)} from your phone`}>
              <IconButton size="small" color="primary" onClick={(e) => dial(lead, e)} aria-label={`Call ${lead.businessName}`}>
                <Phone size={16} />
              </IconButton>
            </Tooltip>
            <Tooltip title="WhatsApp">
              <IconButton
                size="small"
                color="success"
                href={whatsappLink(lead.phone)}
                target="_blank"
                rel="noopener noreferrer"
                onClick={stop}
                aria-label={`WhatsApp ${lead.businessName}`}
              >
                <WhatsAppIcon size={16} />
              </IconButton>
            </Tooltip>
          </>
        ) : (
          <Typography variant="body2" color="text.disabled">
            {lead.doNotContact ? "Do not contact" : "No phone"}
          </Typography>
        )}
      </Stack>

      {/* Where they are, and when to call */}
      <Box sx={{ minWidth: 0, display: "flex", alignItems: "center", gap: 1, gridColumn: { xs: "1 / -1", sm: "auto" } }}>
        <Typography variant="body2" sx={{ fontWeight: 500 }} noWrap>
          <StagePill stage={lead.stage} />
        </Typography>
        {due && !isClosed(lead) && (
          <Typography
            variant="body2"
            noWrap
            sx={{ fontWeight: late || today ? 700 : 400, color: late ? "error.main" : today ? "#b45309" : "text.secondary" }}
          >
            {due}
          </Typography>
        )}
      </Box>

      {/* What happened last */}
      <Box sx={{ minWidth: 0, gridColumn: { xs: "1 / -1", sm: "2 / -1" }, display: { sm: "flex" }, alignItems: "baseline", gap: 1 }}>
        {last ? (
          <>
            <Typography variant="body2" noWrap>
              {last.note || ACTIVITY_TYPES[last.type]}
            </Typography>
            <Typography variant="caption" color="text.secondary" noWrap component="div" sx={{ flexShrink: 0 }}>
              {ago(last.at)}
              {last.byName ? ` by ${last.byName}` : ""}
            </Typography>
          </>
        ) : (
          <Typography variant="body2" color="text.disabled">
            Not contacted yet
          </Typography>
        )}
      </Box>
    </Box>
  );
}

const filterSelect = (label, value, onChange, labels) => (
  <TextField
    select
    size="small"
    fullWidth={false}
    label={label}
    value={value}
    onChange={(e) => onChange(e.target.value)}
    sx={{ flex: { xs: "1 1 calc(50% - 6px)", sm: "0 1 135px" } }}
  >
    <MenuItem value="">All</MenuItem>
    {Object.entries(labels).map(([v, l]) => (
      <MenuItem key={v} value={v}>
        {l}
      </MenuItem>
    ))}
  </TextField>
);

export default function Leads() {
  const navigate = useNavigate();
  const location = useLocation();
  const { notify, confirm } = useFeedback();
  const [me, setMe] = useState(null);
  const [owners, setOwners] = useState([]);
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  // the view lives in the URL (?view=), so the CRM sidebar can open each one
  const [params, setParams] = useSearchParams();
  const tab = TABS.some((t) => t.key === params.get("view")) ? params.get("view") : "today";
  const setTab = (key) => setParams((p) => ({ ...Object.fromEntries(p), view: key }), { replace: true });
  const [page, setPage] = useState(0);
  const [perPage, setPerPage] = useState(() => stored(PER_PAGE_KEY, 25, (v) => PER_PAGE.includes(v)));
  const [columns, setColumns] = useState(() =>
    stored(COLUMNS_KEY, DEFAULT_COLUMNS, (v) => Array.isArray(v) && v.every((k) => typeof k === "string")),
  );
  const [columnsMenu, setColumnsMenu] = useState(null);
  // null: the tab's own order; else { key, dir } from a column header
  const [sort, setSort] = useState(null);
  const [selected, setSelected] = useState(() => new Set());
  const [bulkMenu, setBulkMenu] = useState(null); // { kind: "stage" | "owner", anchor }
  const [bulkLost, setBulkLost] = useState(null); // lost reason being picked for a bulk move
  const [bulkBusy, setBulkBusy] = useState(false);
  // the open lead lives in the URL (?lead=), so Back closes the panel
  const panelId = params.get("lead");
  const [filters, setFilters] = useState({ temperature: "", stage: "", owner: "" });
  // Prefilled lead from "Convert to lead" on the Enquiries page
  // { lead, full }: a prefilled lead (enquiry) opens the full form, a blank one the quick panel
  const toCreate = (prefill) => (prefill ? { lead: prefill, full: Object.keys(prefill).length > 0 } : null);
  const [creating, setCreating] = useState(() => toCreate(location.state?.prefill));
  // "Add Lead" in the sidebar (or "Convert to lead") while already on this page
  useEffect(() => {
    if (location.state?.prefill) setCreating(toCreate(location.state.prefill));
    if (location.state?.importing) setImporting(true);
  }, [location.state]);
  const [importing, setImporting] = useState(Boolean(location.state?.importing));
  const [csvMenu, setCsvMenu] = useState(null);
  const leadOptions = useLeadOptions();
  const may = useMay();
  const canAssign = may("assign.update");
  const canUpdate = may("leads.update");

  useEffect(() => {
    adminAPI
      .getProfile()
      .then((res) => setMe(res?.admin || null))
      .catch(() => {});
    adminAPI
      .listUsers()
      // only people who can open leads can own one
      .then((list) => setOwners(list.filter((u) => hasAccess(u, "leads.read"))))
      .catch(() => {});
  }, []);

  // ponytail: loads every lead in scope and filters in the browser; page it on the server past a few thousand
  const load = useCallback(async ({ quiet } = {}) => {
    if (!quiet) setLoading(true);
    try {
      const res = await leadAPI.getAll();
      setLeads(res.leads || []);
    } catch (err) {
      notify(err.message || "Could not load leads", "error");
    } finally {
      setLoading(false);
    }
  }, [notify]);

  // Load now, and again on coming back to this tab, to pick up leads others added or changed
  useEffect(() => {
    load();
  }, [load]);
  useKeepFresh(() => load({ quiet: true }));

  // Search and filters apply to every tab, so the tab counts match what you see
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const qDigits = digits(q);
    return leads.filter(
      (l) =>
        (!filters.temperature || l.temperature === filters.temperature) &&
        (!filters.stage || l.stage === filters.stage) &&
        (!filters.owner || String(l.owner?._id || l.owner) === filters.owner) &&
        (!q ||
          [l.leadId, l.businessName, l.contactPerson, l.email, l.industry].some((v) => v?.toLowerCase().includes(q)) ||
          (qDigits.length >= 3 && digits(l.phone).includes(qDigits))),
    );
  }, [leads, search, filters]);

  const tabs = useMemo(() => {
    const end = endOfToday();
    return TABS.map((t) => {
      const rows = filtered.filter((l) => t.test(l, end)).sort(t.sort);
      return { ...t, rows };
    });
  }, [filtered]);
  const current = tabs.find((t) => t.key === tab);
  // A clicked column header beats the tab's order, but new leads stay on top
  const sorted = useMemo(() => {
    if (!sort) return current.rows;
    const get = sort.key === "name" ? NAME_SORT : columnsFor(leadOptions).find((c) => c.key === sort.key)?.sort;
    if (!get) return current.rows;
    const dir = sort.dir === "asc" ? 1 : -1;
    return [...current.rows].sort((a, b) => {
      const x = get(a, leadOptions);
      const y = get(b, leadOptions);
      return isNew(b) - isNew(a) || (x > y ? 1 : x < y ? -1 : 0) * dir;
    });
  }, [current, sort, leadOptions]);
  const pages = Math.max(1, Math.ceil(sorted.length / perPage));
  const pageNo = Math.min(page, pages - 1);
  const pageRows = sorted.slice(pageNo * perPage, (pageNo + 1) * perPage);
  const chosen = sorted.filter((l) => selected.has(l._id));

  // Layout: the table (default) or the sales pipeline board (?layout=board), same tab, filters and search
  const board = params.get("layout") === "board";
  const setBoard = (on) =>
    setParams(
      (p) => {
        const next = new URLSearchParams(p);
        if (on) next.set("layout", "board");
        else next.delete("layout");
        return next;
      },
      { replace: true },
    );
  const boardColumns = useMemo(
    () =>
      leadOptions.lists.stages
        .map((s, i) => {
          const rows = sorted.filter((l) => l.stage === s.value);
          return { value: s.value, label: s.label, color: stageColor(s.value, i), leads: rows, total: rows.reduce((t, l) => t + dealValue(l), 0) };
        })
        .filter((s) => s.value !== "lost"), // marking a lead lost (with its reason) is done in the lead panel
    [sorted, leadOptions.lists.stages],
  );
  // Optimistic: the card moves at once and goes back if the server refuses
  const moveLead = async (lead, stage) => {
    const put = (fn) => setLeads((all) => all.map((l) => (l._id === lead._id ? fn(l) : l)));
    put((l) => ({ ...l, stage }));
    try {
      const res = await leadAPI.update(lead._id, { stage });
      put((l) => ({ ...l, ...res.lead, owner: l.owner }));
      notify(`Moved to ${leadOptions.stages[stage] || stage}`, "success");
    } catch (err) {
      put(() => lead);
      notify(err.message || "Could not move the lead", "error");
    }
  };

  const setFilter = (k) => (v) => {
    setFilters((f) => ({ ...f, [k]: v }));
    setPage(0);
  };
  const setLeadParam = (id, replace) =>
    setParams(
      (p) => {
        const next = Object.fromEntries(p);
        if (id) next.lead = id;
        else delete next.lead;
        return next;
      },
      { replace },
    );
  // the first open adds a history entry (Back closes); Prev/Next replace it
  const openId = useCallback((id) => setLeadParam(id, Boolean(panelId)), [panelId]); // eslint-disable-line react-hooks/exhaustive-deps
  const open = (l) => openId(l._id);

  // Row action: reschedule a lead's follow-up without opening it
  const [rescheduling, setRescheduling] = useState(null); // { lead, anchor }
  const [rowBusy, setRowBusy] = useState(false);
  const patchLead = async (lead, changes, done) => {
    setRowBusy(true);
    try {
      const res = await leadAPI.update(lead._id, changes);
      setLeads((all) => all.map((l) => (l._id === lead._id ? { ...l, ...res.lead, owner: l.owner } : l)));
      notify(done, "success");
      return true;
    } catch (err) {
      notify(err.message || "Could not update the lead", "error");
      return false;
    } finally {
      setRowBusy(false);
    }
  };
  const reschedule = async (when, text) => {
    const { lead } = rescheduling;
    if (!(await patchLead(lead, { nextFollowUpAt: when.toISOString() }, `Follow-up set for ${fmtDateTime(when)}`))) return;
    setRescheduling(null);
    if (text) leadAPI.addActivity(lead._id, { type: "note", note: `Follow-up: ${text}` }).catch(() => notify("Could not save the note", "error"));
  };
  const closePanel = () => setLeadParam(null, true);

  const toggleColumn = (key) =>
    setColumns((cur) => {
      const next = cur.includes(key)
        ? cur.filter((k) => k !== key)
        : columnsFor(leadOptions)
            .map((c) => c.key)
            .filter((k) => k === key || cur.includes(k));
      store(COLUMNS_KEY, next);
      return next;
    });
  const sortBy = (key) => {
    // asc, then desc, then back to the tab's order
    setSort((s) => (s?.key !== key ? { key, dir: "asc" } : s.dir === "asc" ? { key, dir: "desc" } : null));
    setPage(0);
  };
  const toggle = (id) =>
    setSelected((cur) => {
      const next = new Set(cur);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  const toggleAll = (on) =>
    setSelected((cur) => {
      const next = new Set(cur);
      pageRows.forEach((l) => (on ? next.add(l._id) : next.delete(l._id)));
      return next;
    });

  const runBulk = async (body, done) => {
    setBulkBusy(true);
    try {
      const res = await leadAPI.bulk({ ids: chosen.map((l) => l._id), ...body });
      notify(done(res.count), "success");
      setSelected(new Set());
      setBulkMenu(null);
      setBulkLost(null);
      load({ quiet: true });
    } catch (err) {
      notify(err.message || "Could not update the leads", "error");
    } finally {
      setBulkBusy(false);
    }
  };
  const plural = (n) => `${n} lead${n === 1 ? "" : "s"}`;
  const bulkStage = (stage) => {
    if (stage === "lost") {
      setBulkMenu(null);
      setBulkLost("");
    } else runBulk({ action: "stage", stage }, (n) => `${plural(n)} moved to ${leadOptions.stages[stage] || stage}`);
  };
  const bulkDelete = async () => {
    const ok = await confirm({
      title: "Delete leads",
      message: `Delete ${plural(chosen.length)} and their history? This cannot be undone.`,
      confirmLabel: "Delete",
    });
    if (ok) runBulk({ action: "delete" }, (n) => `${plural(n)} deleted`);
  };

  return (
    // The leads fill the page from edge to edge (.flush: the frame puts no margin around it). On wide
    // screens the table scrolls inside, so the views, the filters and the column names stay in sight
    <Box className="flush" sx={{ "@media screen": { height: "100%" } }}>
      <Paper
        sx={{
          overflow: "clip",
          border: 0,
          borderRadius: 0,
          minHeight: "100%",
          ...(!board && { "@media screen": { display: { lg: "flex" }, flexDirection: "column", height: { lg: "max(480px, 100%)" }, "& > *": { flexShrink: 0 } } }),
        }}
      >
        {/* Header: the views, with import/export and new lead on the right (above the tabs
            on small screens); search, filters and layout sit in the row below */}
        <Box
          sx={{
            display: "flex",
            flexDirection: { xs: "column-reverse", lg: "row" },
            alignItems: { lg: "center" },
            justifyContent: "space-between",
            borderBottom: 1,
            borderColor: "divider",
            px: 1,
            // where the page itself scrolls, the views stay at its top (the buttons above them don't)
            position: { xs: "sticky", lg: "static" },
            top: "-50px",
            zIndex: 4,
            bgcolor: "background.paper",
          }}
        >
          <Box role="tablist" aria-label="Lead views" sx={{ display: "flex", overflowX: "auto", minWidth: 0, maxWidth: "100%" }}>
            {tabs.map((t) => {
              const active = t.key === tab;
              const Icon = t.icon;
              return (
                <ButtonBase
                  key={t.key}
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    setTab(t.key);
                    setPage(0);
                    setSelected(new Set());
                  }}
                  sx={{
                    px: 2,
                    py: 1.75,
                    gap: 1,
                    fontSize: 15,
                    fontWeight: active ? 700 : 500,
                    color: active ? INK : "text.secondary",
                    whiteSpace: "nowrap",
                    boxShadow: active ? `inset 0 -3px 0 ${t.tone.accent}` : "none",
                    "&:hover": { color: INK, bgcolor: "#fbfaff" },
                    "&.Mui-focusVisible": { outline: "2px solid", outlineColor: t.tone.accent, outlineOffset: -2 },
                  }}
                >
                  <Icon size={17} color={t.tone.accent} />
                  {t.label}
                  <Box
                    component="span"
                    sx={{
                      minWidth: 22,
                      px: 0.75,
                      borderRadius: 0.75,
                      fontSize: 12,
                      fontWeight: 700,
                      lineHeight: "20px",
                      textAlign: "center",
                      bgcolor: t.tone.bg,
                      color: t.tone.fg,
                      opacity: t.rows.length ? 1 : 0.6,
                    }}
                  >
                    {t.rows.length}
                  </Box>
                </ButtonBase>
              );
            })}
          </Box>
          <Stack
            direction="row"
            sx={{
              gap: 1,
              flexShrink: 0,
              justifyContent: "flex-end",
              px: { xs: 1, md: 1.5 },
              pt: { xs: 1.5, lg: 0 },
              "& > .MuiButton-root": { flex: { xs: "1 1 auto", sm: "0 0 auto" }, whiteSpace: "nowrap" },
            }}
          >
            <Button
              variant="outlined"
              startIcon={<FileSpreadsheet size={16} />}
              endIcon={<ChevronDown size={16} />}
              onClick={(e) => setCsvMenu(e.currentTarget)}
              aria-haspopup="menu"
              aria-expanded={Boolean(csvMenu)}
            >
              {may("import.create") ? "Import / Export" : "Export"}
            </Button>
            <Menu
              anchorEl={csvMenu}
              open={Boolean(csvMenu)}
              onClose={() => setCsvMenu(null)}
              anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
              transformOrigin={{ vertical: "top", horizontal: "right" }}
            >
              {/* exports what the list shows now: tab, filters and search applied */}
              <MenuItem
                disabled={loading || !current.rows.length}
                onClick={() => {
                  setCsvMenu(null);
                  exportLeads(current.rows, leadOptions);
                }}
              >
                <ListItemIcon>
                  <Download size={18} />
                </ListItemIcon>
                <ListItemText
                  primary={`Export ${current.rows.length} lead${current.rows.length === 1 ? "" : "s"}`}
                  secondary={`${current.label}, as a CSV file`}
                />
              </MenuItem>
              {may("import.create") && (
                <MenuItem
                  onClick={() => {
                    setCsvMenu(null);
                    setImporting(true);
                  }}
                >
                  <ListItemIcon>
                    <Upload size={18} />
                  </ListItemIcon>
                  <ListItemText primary="Import leads" secondary="From a CSV file" />
                </MenuItem>
              )}
            </Menu>
            {may("leads.create") && (
              <Button variant="contained" disableElevation startIcon={<Plus size={16} />} onClick={() => setCreating({ lead: {}, full: false })}>
                New lead
              </Button>
            )}
          </Stack>
        </Box>

        {/* Find and narrow down, then choose how the list looks */}
        <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1.5, alignItems: "center", p: 1.5, borderBottom: 1, borderColor: "divider" }}>
          <SearchField
            value={search}
            onChange={(v) => {
              setSearch(v);
              setPage(0);
            }}
            placeholder="Search name, email, company, phone or lead ID"
            sx={{ flex: { xs: "1 1 100%", sm: "1 1 220px" }, maxWidth: { sm: 380 } }}
          />
          {filterSelect("Temperature", filters.temperature, setFilter("temperature"), TEMPERATURES)}
          {filterSelect("Stage", filters.stage, setFilter("stage"), leadOptions.stages)}
          {filterSelect("Owner", filters.owner, setFilter("owner"), Object.fromEntries(owners.map((u) => [u._id, u.username])))}
          <Stack
            direction="row"
            sx={{
              alignItems: "center",
              gap: 1,
              flexShrink: 0,
              ml: "auto",
              width: { xs: "100%", sm: "auto" },
              justifyContent: { xs: "space-between", sm: "flex-end" },
            }}
          >
          <Button
            variant="outlined"
            color="inherit"
            startIcon={<Columns3 size={16} />}
            onClick={(e) => setColumnsMenu(e.currentTarget)}
            aria-haspopup="menu"
            sx={{ display: board ? "none" : { xs: "none", lg: "inline-flex" }, borderColor: "divider" }}
          >
            Columns
            <Box component="span" sx={{ ml: 1, px: 0.75, borderRadius: 0.75, fontSize: 12, bgcolor: "action.hover" }}>
              {columns.length}
            </Box>
          </Button>
          <Menu anchorEl={columnsMenu} open={Boolean(columnsMenu)} onClose={() => setColumnsMenu(null)}>
            <MenuItem disabled dense>
              <ListItemText primary="Name is always shown" />
            </MenuItem>
            {columnsFor(leadOptions).map((c) => (
              <MenuItem key={c.key} dense onClick={() => toggleColumn(c.key)}>
                <Checkbox size="small" checked={columns.includes(c.key)} sx={{ p: 0, mr: 1.5 }} tabIndex={-1} />
                <ListItemText primary={c.label} />
              </MenuItem>
            ))}
            <MenuItem
              dense
              onClick={() => {
                setColumns(DEFAULT_COLUMNS);
                store(COLUMNS_KEY, DEFAULT_COLUMNS);
              }}
            >
              <ListItemText primary="Reset to default" slotProps={{ primary: { color: "primary" } }} />
            </MenuItem>
          </Menu>
            {/* Table here, or the sales pipeline board: a pill slides under the chosen one */}
            <Box
              role="radiogroup"
              aria-label="Layout"
              sx={{ position: "relative", display: "flex", p: 0.5, borderRadius: 1, bgcolor: "#f6f5fa", flex: "none" }}
            >
              <Box
                aria-hidden
                sx={{
                  position: "absolute",
                  top: 4,
                  left: 4,
                  width: 84,
                  height: 30,
                  borderRadius: 0.75,
                  bgcolor: "background.paper",
                  boxShadow: "0 1px 3px rgba(0,0,0,0.15)",
                  transform: board ? "translateX(84px)" : "none",
                  transition: "transform 200ms ease",
                }}
              />
              {[
                ["table", "Table", Table2],
                ["board", "Board", Kanban],
              ].map(([key, label, icon]) => {
                const Icon = icon;
                const on = (key === "board") === board;
                return (
                  <ButtonBase
                    key={key}
                    role="radio"
                    aria-checked={on}
                    onClick={() => setBoard(key === "board")}
                    sx={{
                      position: "relative",
                      width: 84,
                      height: 30,
                      gap: 0.75,
                      borderRadius: 0.75,
                      fontSize: 13.5,
                      fontWeight: on ? 700 : 500,
                      color: on ? "text.primary" : "text.secondary",
                      transition: "color 200ms",
                    }}
                  >
                    <Icon size={16} />
                    {label}
                  </ButtonBase>
                );
              })}
            </Box>
          </Stack>
        </Box>

        {/* What to do with the ticked leads */}
        {chosen.length > 0 && (
          <Stack
            direction="row"
            spacing={1}
            useFlexGap
            sx={{ alignItems: "center", flexWrap: "wrap", px: 2.5, py: 1.25, bgcolor: "#eff6ff", borderBottom: 1, borderColor: "divider" }}
          >
            <Typography sx={{ fontWeight: 600, mr: 1 }}>{chosen.length} selected</Typography>
            {canUpdate && (
              <Button
                size="small"
                variant="outlined"
                endIcon={<ChevronDown size={15} />}
                disabled={bulkBusy}
                onClick={(e) => setBulkMenu({ kind: "stage", anchor: e.currentTarget })}
              >
                Change stage
              </Button>
            )}
            {canAssign && (
              <Button
                size="small"
                variant="outlined"
                startIcon={<UserCheck size={15} />}
                endIcon={<ChevronDown size={15} />}
                disabled={bulkBusy}
                onClick={(e) => setBulkMenu({ kind: "owner", anchor: e.currentTarget })}
              >
                Assign
              </Button>
            )}
            {may("leads.delete") && (
              <Button size="small" variant="outlined" color="error" startIcon={<Trash2 size={15} />} disabled={bulkBusy} onClick={bulkDelete}>
                Delete
              </Button>
            )}
            <Button size="small" color="inherit" startIcon={<X size={15} />} onClick={() => setSelected(new Set())} sx={{ ml: "auto" }}>
              Clear
            </Button>
            <Menu anchorEl={bulkMenu?.anchor} open={Boolean(bulkMenu)} onClose={() => setBulkMenu(null)}>
              {bulkMenu?.kind === "stage"
                ? Object.keys(leadOptions.stages).map((st) => (
                    <MenuItem key={st} onClick={() => bulkStage(st)}>
                      <StagePill stage={st} />
                    </MenuItem>
                  ))
                : owners.map((o) => (
                    <MenuItem
                      key={o._id}
                      onClick={() => runBulk({ action: "assign", owner: o._id }, (n) => `${plural(n)} assigned to ${o.username}`)}
                    >
                      {o.username}
                    </MenuItem>
                  ))}
            </Menu>
          </Stack>
        )}

        {loading ? (
          <LoadingState text="Loading leads..." />
        ) : current.rows.length === 0 ? (
          <Stack spacing={1.5} sx={{ alignItems: "center", textAlign: "center", py: 8, px: 2 }}>
            <Target size={28} color="#9ca3af" />
            <Typography sx={{ fontWeight: 600 }}>
              {tab === "today" ? "No calls due today" : search || filters.temperature || filters.stage || filters.owner ? "Nothing matches" : "No leads here"}
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ maxWidth: 360 }}>
              {tab === "today"
                ? "Every follow-up is done. Add a new lead, or look at Upcoming to get ahead."
                : search || filters.temperature || filters.stage || filters.owner
                  ? "Try a different search or clear the filters."
                  : may("leads.create") ? "Add a lead with the New lead button." : "Leads given to you show here."}
            </Typography>
          </Stack>
        ) : board ? (
          <Box key={tab} className="rise" sx={{ p: { xs: 1.5, md: 2 } }}>
            <PipelineBoard columns={boardColumns} onMove={canUpdate ? moveLead : undefined} onOpen={open} />
          </Box>
        ) : (
          <>
            <LeadTable
              key={`${tab} ${pageNo}`} // another page starts at its top
              rows={pageRows}
              start={pageNo * perPage}
              columns={columns}
              options={leadOptions}
              sort={sort}
              onSort={sortBy}
              selected={selected}
              onToggle={canUpdate || may("leads.delete") ? toggle : undefined}
              onToggleAll={toggleAll}
              onOpen={open}
              openId={panelId}
              onReschedule={canUpdate ? (lead, anchor) => setRescheduling({ lead, anchor }) : undefined}
              assign={{
                owners,
                canAssign,
                onAssign: (lead, u) =>
                  patchLead(lead, { owner: u._id }, `${lead.businessName} assigned to ${u.username}`).then(
                    (ok) => ok && setLeads((all) => all.map((l) => (l._id === lead._id ? { ...l, owner: { _id: u._id, username: u.username } } : l))),
                  ),
              }}
            />
            <FollowUpPicker
              key={rescheduling ? rescheduling.lead._id : "closed"}
              anchorEl={rescheduling?.anchor || null}
              busy={rowBusy}
              onClose={() => setRescheduling(null)}
              onSave={reschedule}
            />
            <Box component="ul" key={`list ${tab} ${pageNo}`} className="rise" sx={{ listStyle: "none", m: 0, p: 0, display: { lg: "none" } }}>
              {pageRows.map((l) => (
                <LeadRow key={l._id} lead={l} onOpen={() => open(l)} />
              ))}
            </Box>
            {/* Pages */}
            <Stack
              direction="row"
              useFlexGap
              sx={{ alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 1.5, mt: "auto", px: 2.5, py: 1.5, borderTop: 1, borderColor: "divider" }}
            >
              <Typography variant="body2" color="text.secondary">
                Showing{" "}
                <Box component="strong" sx={{ color: "text.primary" }}>
                  {pageNo * perPage + 1}–{pageNo * perPage + pageRows.length}
                </Box>{" "}
                of{" "}
                <Box component="strong" sx={{ color: "text.primary" }}>
                  {sorted.length}
                </Box>{" "}
                leads
              </Typography>
              <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
                <Button size="small" variant="outlined" color="inherit" startIcon={<ChevronLeft size={15} />} disabled={pageNo === 0} onClick={() => setPage(pageNo - 1)} sx={{ borderColor: "divider" }}>
                  Prev
                </Button>
                <Typography variant="body2" sx={{ whiteSpace: "nowrap" }}>
                  Page {pageNo + 1} of {pages}
                </Typography>
                <Button size="small" variant="contained" endIcon={<ChevronRight size={15} />} disabled={pageNo >= pages - 1} onClick={() => setPage(pageNo + 1)}>
                  Next
                </Button>
              </Stack>
              <Stack direction="row" spacing={1} sx={{ alignItems: "center", flexShrink: 0 }}>
                <Typography variant="body2" color="text.secondary" sx={{ whiteSpace: "nowrap" }}>
                  Rows per page
                </Typography>
                <TextField
                  select
                  size="small"
                  value={perPage}
                  sx={{ "& .MuiSelect-select": { py: 0.5, fontSize: 14 } }}
                  onChange={(e) => {
                    setPerPage(e.target.value);
                    store(PER_PAGE_KEY, e.target.value);
                    setPage(0);
                  }}
                  slotProps={{ htmlInput: { "aria-label": "Rows per page" } }}
                >
                  {PER_PAGE.map((n) => (
                    <MenuItem key={n} value={n}>
                      {n}
                    </MenuItem>
                  ))}
                </TextField>
              </Stack>
            </Stack>
          </>
        )}
      </Paper>

      <WeeklyTargets owner={filters.owner} />

      {panelId && (
        <LeadPanel
          id={panelId}
          ids={sorted.map((l) => l._id)}
          onOpen={openId}
          onClose={closePanel}
          onChanged={() => load({ quiet: true })}
          onDeleted={() => {
            closePanel();
            load({ quiet: true });
          }}
          owners={owners}
          me={me}
        />
      )}

      {/* Moving several leads to Lost needs one reason for all of them */}
      <Dialog open={bulkLost !== null} onClose={() => setBulkLost(null)} maxWidth="xs" fullWidth>
        <DialogTitle>Why were these deals lost?</DialogTitle>
        <DialogContent sx={{ pt: "8px !important" }}>
          <TextField select fullWidth label="Lost reason" value={bulkLost || ""} onChange={(e) => setBulkLost(e.target.value)}>
            {Object.entries(leadOptions.lostReasons).map(([v, l]) => (
              <MenuItem key={v} value={v}>
                {l}
              </MenuItem>
            ))}
          </TextField>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setBulkLost(null)}>Cancel</Button>
          <Button
            variant="contained"
            color="error"
            disabled={bulkBusy || !bulkLost}
            onClick={() => runBulk({ action: "stage", stage: "lost", lostReason: bulkLost }, (n) => `${plural(n)} marked as lost`)}
          >
            Mark {plural(chosen.length)} lost
          </Button>
        </DialogActions>
      </Dialog>

      {importing && (
        <ImportLeadsDialog
          onClose={() => {
            setImporting(false);
            if (location.state?.importing) navigate(location.pathname + location.search, { replace: true, state: null });
          }}
          onImported={load}
        />
      )}

      {creating && !creating.full && (
        <QuickLead
          owners={owners}
          canAssign={canAssign}
          onClose={() => {
            setCreating(null);
            navigate(location.pathname + location.search, { replace: true, state: null });
          }}
          onMore={(values) => setCreating({ lead: values, full: true })}
          onSaved={(lead) => {
            notify(`Lead ${lead.leadId} added`, "success");
            setCreating(null);
            load({ quiet: true });
            setParams((p) => ({ ...Object.fromEntries(p), lead: lead._id }), { replace: true, state: null });
          }}
        />
      )}

      {creating?.full && (
        <LeadForm
          lead={creating.lead}
          owners={owners}
          canAssign={canAssign}
          onClose={() => {
            setCreating(null);
            navigate(location.pathname + location.search, { replace: true, state: null });
          }}
          onSaved={(lead) => {
            notify(`Lead ${lead.leadId} created`, "success");
            navigate(`/dashboard/crm/leads/${lead._id}`);
          }}
        />
      )}
    </Box>
  );
}
