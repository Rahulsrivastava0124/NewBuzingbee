import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import ButtonBase from "@mui/material/ButtonBase";
import Checkbox from "@mui/material/Checkbox";
import Chip from "@mui/material/Chip";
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
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import {
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Columns3,
  Download,
  FileSpreadsheet,
  Kanban,
  Phone,
  Plus,
  Table2,
  Target,
  Trash2,
  Upload,
  UserCheck,
  X,
} from "lucide-react";
import TextField from "../../components/TextField";
import { adminAPI, hasAccess, isTelecaller, leadAPI } from "../../services/api";
import { useKeepFresh } from "../../services/useKeepFresh";
import { useFeedback } from "../../components/Feedback";
import useMay from "../../utils/useMay";
import useDialOnPhone from "./useDialOnPhone";
import { LoadingState, SearchField, WhatsAppIcon } from "../../components/common";
import { dueLabel, fmtDate } from "../../utils/format";
import LeadForm from "./LeadForm";
import LeadPanel from "./LeadPanel";
import PipelineBoard from "./PipelineBoard";
import { arrowTest, dealValue, isClosed } from "./pipelineStages";
import LeadCalendar from "./LeadCalendar";
import { KINDS } from "./calendar";
import QuickLead from "./QuickLead";
import LeadTable, { DEFAULT_COLUMNS, NAME_SORT, columnsFor } from "./LeadTable";
import { byKind, namesOf, worksOn } from "./people";
import { filterSelect, ICON_BUTTON, names } from "./filters";
import StageFilter from "./StageFilter";
import useStageArrows from "./useStageArrows";
import { store, stored } from "./stored";
import StagePill from "./StagePill";
import ImportLeadsDialog from "./LeadImport";
import { exportLeads } from "./leadCsv";
import { ACTIVITY_TYPES, TEMPERATURES, fmtDateTime, prettyPhone } from "./labels";
import FollowUpPicker from "./FollowUpPicker";
import { useLeadOptions } from "./useLeadOptions";
import LeadMarks from "./LeadMarks";

const LAYOUTS = [
  ["table", "Table", Table2],
  ["board", "Board", Kanban],
  ["calendar", "Calendar", CalendarDays],
];
const PER_PAGE = [25, 50, 100];
const COLUMNS_KEY = "crm.leadColumns.v6"; // v6: the lead's ID on by default
const isKeys = (v) => Array.isArray(v) && v.every((k) => typeof k === "string");
const WIDTHS_KEY = "crm.leadColumnWidths";
const PER_PAGE_KEY = "crm.leadsPerPage";

const TEMP_DOT = { hot: "#dc2626", warm: "#f59e0b", cold: "#3b82f6", "not-qualified": "#9ca3af" };
const TEMP_RANK = { hot: 0, warm: 1, cold: 2, "not-qualified": 3 };

const digits = (phone = "") => phone.replace(/\D/g, "");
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
// The list's order: new, then overdue, then hottest; the closed ones last, the latest on top
const inOrder = (a, b) => isClosed(a) - isClosed(b) || (isClosed(a) ? new Date(b.updatedAt) - new Date(a.updatedAt) : newFirst(a, b));

// The Follow-up filter (?view=): "To call today" is the caller's working queue
const startOfToday = () => new Date().setHours(0, 0, 0, 0);
const isLate = (l, end) => dueBy(l, end) && new Date(l.nextFollowUpAt) < startOfToday();
const FOLLOW_UPS = {
  today: { label: "To call today", test: dueBy },
  due: { label: "Due today, not late", test: (l, end) => dueBy(l, end) && !isLate(l, end) },
  late: { label: "Late", test: isLate },
  upcoming: { label: "Upcoming", test: (l, end) => !isClosed(l) && !dueBy(l, end) },
  open: { label: "All open", test: (l) => !isClosed(l) },
  closed: { label: "Closed", test: isClosed },
  new: { label: "Came in today", test: (l) => new Date(l.createdAt) >= startOfToday() },
};

// Phones and tablets (below lg): one card per lead
function LeadRow({ lead, onOpen }) {
  const last = lead.activities?.[lead.activities.length - 1];
  const due = lead.nextFollowUpAt ? dueLabel(lead.nextFollowUpAt) : "";
  const late = /overdue/i.test(due);
  const today = /today/i.test(due);
  const stop = (e) => e.stopPropagation();
  const dial = useDialOnPhone();
  const { shows } = useLeadOptions();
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
        "&:hover": { bgcolor: "var(--soft)" },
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
            <Typography sx={{ fontWeight: 500 }} noWrap>
              {lead.businessName}
            </Typography>
            <LeadMarks lead={lead} />
          </Stack>
          <Typography variant="body2" color="text.secondary" noWrap>
            {[shows("contactPerson", lead.contactPerson) && lead.contactPerson, shows("industry", lead.industry) && lead.industry, namesOf(lead) && `owned by ${namesOf(lead)}`]
              .filter(Boolean)
              .join(", ")}
          </Typography>
        </Box>
      </Stack>

      {/* Reach them: one tap, without opening the lead */}
      <Stack direction="row" spacing={0.5} sx={{ alignItems: "center", gridRow: 1, gridColumn: { xs: 2, sm: 3 } }}>
        {lead.phone && !lead.doNotContact ? (
          <>
            <Typography sx={{ fontWeight: 500, mr: 0.5, display: { xs: "none", sm: "block" }, whiteSpace: "nowrap" }}>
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
            sx={{ fontWeight: late || today ? 500 : 400, color: late ? "error.main" : today ? "var(--amber)" : "text.secondary" }}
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

export default function Leads() {
  const navigate = useNavigate();
  const location = useLocation();
  const { notify, confirm } = useFeedback();
  const [me, setMe] = useState(null);
  const [owners, setOwners] = useState([]);
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  // the stage (?stage=), the follow-up (?view=) and whose leads (?owner=) live in the URL, so other pages can link to them
  const [params, setParams] = useSearchParams();
  const setParam = (key, value) => {
    setParams(
      (p) => {
        const next = new URLSearchParams(p);
        if (value) next.set(key, value);
        else next.delete(key);
        return next;
      },
      { replace: true },
    );
    setPage(0);
    setSelected(new Set());
  };
  // Layout: the table (default), the sales pipeline board or the calendar (?layout=), same filters and search.
  // The board has a column for every stage and the calendar a place for every date, so the stage arrows are
  // the table's only, and the calendar has no follow-up filter
  const layout = LAYOUTS.some(([key]) => key === params.get("layout")) ? params.get("layout") : "table";
  const board = layout === "board";
  const calendar = layout === "calendar";
  const view = !calendar && FOLLOW_UPS[params.get("view")] ? params.get("view") : "";
  const [kind, setKind] = useState(""); // the calendar's own filter
  const ownerId = params.get("owner") || "";
  const [page, setPage] = useState(0);
  const [perPage, setPerPage] = useState(() => stored(PER_PAGE_KEY, 25, (v) => PER_PAGE.includes(v)));
  const [columns, setColumns] = useState(() =>
    // what someone chose before v6 stays, with the ID added
    stored(COLUMNS_KEY, [...new Set(["leadId", ...stored("crm.leadColumns.v5", DEFAULT_COLUMNS, isKeys)])], isKeys),
  );
  const [widths, setWidths] = useState(() => stored(WIDTHS_KEY, {}, (v) => v && Object.values(v).every((w) => w > 0)));
  const saveWidths = (next) => {
    setWidths(next);
    store(WIDTHS_KEY, next);
  };
  const [columnsMenu, setColumnsMenu] = useState(null);
  // null: the list's own order; else { key, dir } from a column header
  const [sort, setSort] = useState(null);
  const [selected, setSelected] = useState(() => new Set());
  const [bulkMenu, setBulkMenu] = useState(null); // { kind: "stage" | "owner", anchor }
  const [bulkLost, setBulkLost] = useState(null); // lost reason being picked, for a bulk move or
  const [dropped, setDropped] = useState(null); // the lead dropped on the board's Lost column
  const [bulkBusy, setBulkBusy] = useState(false);
  // the open lead lives in the URL (?lead=), so Back closes the panel
  const panelId = params.get("lead");
  const [temperature, setTemperature] = useState("");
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
  const { stageOf, words } = leadOptions;
  // Which arrow is open: a stage, one they made, or "" for every lead (?stage=all in links from other
  // pages). With none asked for it is the first in their row
  const arrows = useStageArrows();
  const asked = params.get("stage");
  const arrow = layout !== "table" || asked === "all" ? undefined : arrows.stages.find((s) => s.value === (leadOptions.stages[asked] ? stageOf(asked) : asked)) || arrows.stages.find((s) => s.value === arrows.first);
  const stage = arrow?.value || "";
  const may = useMay();
  const canAssign = may("assign.update");
  const canUpdate = may("leads.update");
  const everyone = may("everyone.read"); // else the list is their own leads: nobody to filter by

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
  const newest = useRef(0); // only the newest answer counts: an older one can still hold a deleted lead
  const load = useCallback(async ({ quiet } = {}) => {
    const turn = ++newest.current;
    if (!quiet) setLoading(true);
    try {
      const res = await leadAPI.getAll();
      if (turn === newest.current) setLeads(res.leads || []);
    } catch (err) {
      notify(err.message || "Could not load leads", "error");
    } finally {
      setLoading(false);
    }
  }, [notify]);

  // Deleted leads leave the list at once, not when the whole list has come again
  const drop = (ids) => {
    setLeads((cur) => cur.filter((l) => !ids.includes(l._id)));
    load({ quiet: true });
  };

  // Load now, and again on coming back to this tab, to pick up leads others added or changed
  useEffect(() => {
    load();
  }, [load]);
  useKeepFresh(() => load({ quiet: true }));

  // Everything but the stage: the counts on the stages match what you see
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const qDigits = digits(q);
    const end = endOfToday();
    return leads.filter(
      (l) =>
        (!view || FOLLOW_UPS[view].test(l, end)) &&
        (!temperature || l.temperature === temperature) &&
        (!ownerId || (ownerId === "none" ? !l.owner : worksOn(l, ownerId))) &&
        (!q ||
          [l.leadId, l.businessName, l.contactPerson, l.email, l.industry].some((v) => v?.toLowerCase().includes(q)) ||
          (qDigits.length >= 3 && digits(l.phone).includes(qDigits))),
    );
  }, [leads, search, temperature, ownerId, view]);

  const rows = useMemo(() => (arrow ? filtered.filter(arrowTest(arrow, stageOf)) : [...filtered]).sort(inOrder), [filtered, arrow, stageOf]);
  const officePerson = owners.find((u) => u._id === ownerId && !isTelecaller(u));
  const narrowed = Boolean(search || view || stage || temperature || ownerId);
  // A clicked column header beats the list's own order, but new leads stay on top
  const sorted = useMemo(() => {
    if (!sort) return rows;
    const get = sort.key === "name" ? NAME_SORT : columnsFor(leadOptions).find((c) => c.key === sort.key)?.sort;
    if (!get) return rows;
    const dir = sort.dir === "asc" ? 1 : -1;
    return [...rows].sort((a, b) => {
      const x = get(a, leadOptions);
      const y = get(b, leadOptions);
      return isNew(b) - isNew(a) || (x > y ? 1 : x < y ? -1 : 0) * dir;
    });
  }, [rows, sort, leadOptions]);
  const pages = Math.max(1, Math.ceil(sorted.length / perPage));
  const pageNo = Math.min(page, pages - 1);
  const pageRows = sorted.slice(pageNo * perPage, (pageNo + 1) * perPage);
  const chosen = sorted.filter((l) => selected.has(l._id));

  const boardColumns = useMemo(
    () =>
      leadOptions.lists.stages
        .map((s) => {
          const inStage = sorted.filter((l) => stageOf(l.stage) === s.value);
          return { value: s.value, label: s.label, milestone: s.milestone, color: s.color, leads: inStage, total: inStage.reduce((t, l) => t + dealValue(l), 0) };
        }),
    [sorted, leadOptions.lists.stages, stageOf],
  );
  // Optimistic: the card moves at once and goes back if the server refuses
  const moveLead = async (lead, stage, lostReason) => {
    if (stage === stageOf(lead.stage)) return; // dropped back in its own column
    if (stage === "lost" && !lostReason) {
      setDropped(lead);
      setBulkLost("");
      return;
    }
    const put = (fn) => setLeads((all) => all.map((l) => (l._id === lead._id ? fn(l) : l)));
    put((l) => ({ ...l, stage }));
    try {
      const res = await leadAPI.update(lead._id, { stage, ...(lostReason && { lostReason }) });
      put((l) => ({ ...l, ...res.lead }));
      notify(`Moved to ${leadOptions.stages[stage] || stage}`, "success");
    } catch (err) {
      put(() => lead);
      notify(err.message || "Could not move the lead", "error");
    }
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
  // the first open adds a history entry (Back closes); Prev/Next replace it.
  // Made anew with the address, or it would put back an older stage and follow-up
  const openId = useCallback((id) => setLeadParam(id, Boolean(panelId)), [params]); // eslint-disable-line react-hooks/exhaustive-deps
  const open = (l) => openId(l._id);

  // Row action: reschedule a lead's follow-up without opening it
  const [rescheduling, setRescheduling] = useState(null); // { lead, anchor }
  const [rowBusy, setRowBusy] = useState(false);
  const patchLead = async (lead, changes, done) => {
    setRowBusy(true);
    try {
      const res = await leadAPI.update(lead._id, changes);
      setLeads((all) => all.map((l) => (l._id === lead._id ? { ...l, ...res.lead } : l)));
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
    // asc, then desc, then back to the list's own order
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
      if (body.action === "delete") drop(chosen.map((l) => l._id));
      else load({ quiet: true });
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
      setDropped(null);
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

  const newLead = may("leads.create") && (
    <Button
      variant="contained"
      startIcon={<Plus size={16} />}
      onClick={() => setCreating({ lead: {}, full: false })}
      sx={{ flex: { xs: "1 1 auto", sm: "none" }, alignSelf: { sm: "flex-end", lg: "auto" }, whiteSpace: "nowrap" }}
    >
      New lead
    </Button>
  );

  return (
    // The leads fill the page from edge to edge (.flush: the frame puts no margin around it). On wide
    // screens the table scrolls inside, so the stages, the filters and the column names stay in sight
    <Box className="flush" sx={{ "@media screen": { height: "100%" } }}>
      <Paper
        sx={{
          overflow: "clip",
          border: 0,
          borderRadius: 0,
          minHeight: "100%",
          // the board fills the screen at every width, the others on wide ones
          "@media screen": {
            display: board ? "flex" : { lg: "flex" },
            flexDirection: "column",
            height: board ? "max(560px, 100%)" : { lg: "max(480px, 100%)" },
            "& > *": { flexShrink: 0 },
          },
        }}
      >
        {/* The stages as arrows, then new lead (above them on small screens) */}
        {layout === "table" && (
          <Box
            sx={{
              display: "flex",
              flexDirection: { xs: "column-reverse", lg: "row" },
              alignItems: { lg: "center" },
              gap: 1.5,
              p: 1.5,
              borderBottom: 1,
              borderColor: "divider",
              // where the page itself scrolls, the stages stay at its top (the button above them doesn't)
              position: { xs: "sticky", lg: "static" },
              top: newLead ? "-50px" : 0,
              zIndex: 4,
              bgcolor: "background.paper",
            }}
          >
            <StageFilter value={stage} onChange={(v) => setParam("stage", v)} leads={filtered} arrows={arrows} />
            {newLead}
          </Box>
        )}

        {/* Find and narrow down, then choose how the list looks */}
        <Box sx={{ display: "flex", flexWrap: "wrap", gap: { xs: 1.5, lg: 1 }, alignItems: "center", p: 1.5, borderBottom: 1, borderColor: "divider" }}>
          {filterSelect(leadOptions.builtin("temperature").label, temperature, (v) => (setTemperature(v), setPage(0)), TEMPERATURES, 140)}
          {calendar ? filterSelect("Show", kind, setKind, KINDS) : filterSelect("Follow-up", view, (v) => setParam("view", v), Object.fromEntries(Object.entries(FOLLOW_UPS).filter(([k]) => k !== "closed" || !(me && isTelecaller(me))).map(([k, f]) => [k, f.label])))}
          {everyone && owners.some(isTelecaller) && filterSelect("Telecaller", ownerId, (v) => setParam("owner", v), names(owners.filter(isTelecaller)))}
          {ownerId === "none" && <Chip label="Not given to anyone" onDelete={() => setParam("owner", "")} sx={{ height: 40, borderRadius: 1 }} />}
          {/* opened from someone's count on the Team page: whose leads these are, and the way back to all */}
          {officePerson && <Chip label={`${officePerson.username}'s leads`} onDelete={() => setParam("owner", "")} sx={{ height: 40, borderRadius: 1 }} />}
          <SearchField
            value={search}
            onChange={(v) => {
              setSearch(v);
              setPage(0);
            }}
            placeholder="Search leads..."
            sx={{ flex: { xs: "1 1 100%", sm: "1 1 140px" }, maxWidth: { sm: 380 } }}
          />
          <Stack
            direction="row"
            sx={{
              alignItems: "center",
              gap: 1,
              flexShrink: 0,
              ml: "auto",
              width: { xs: "100%", sm: "auto" },
              justifyContent: "space-between",
            }}
          >
          <Button
            variant="outlined"
            color="inherit"
            onClick={(e) => setColumnsMenu(e.currentTarget)}
            aria-haspopup="menu"
            aria-label="Columns"
            title="Columns"
            sx={{ ...ICON_BUTTON, display: layout === "table" ? { xs: "none", lg: "inline-flex" } : "none" }}
          >
            <Columns3 size={18} />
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
                saveWidths({});
              }}
            >
              <ListItemText primary="Reset to default" slotProps={{ primary: { color: "primary" } }} />
            </MenuItem>
          </Menu>
            {/* Table, board or calendar: a coloured tab slides under the chosen one. On a phone only the icons fit */}
            <Box
              role="radiogroup"
              aria-label="Layout"
              sx={{ position: "relative", display: "flex", p: 0.5, borderRadius: 1, bgcolor: "var(--blue-soft)", flex: "none" }}
            >
              <Box
                aria-hidden
                sx={{
                  position: "absolute",
                  top: 4,
                  left: 4,
                  width: { xs: 44, sm: 84 },
                  height: 32,
                  borderRadius: 0.75,
                  bgcolor: "info.main",
                  transform: `translateX(${LAYOUTS.findIndex(([key]) => key === layout) * 100}%)`,
                  transition: "transform 200ms ease",
                }}
              />
              {LAYOUTS.map(([key, label, icon]) => {
                const Icon = icon;
                const on = key === layout;
                return (
                  <ButtonBase
                    key={key}
                    role="radio"
                    aria-checked={on}
                    aria-label={label}
                    title={label}
                    onClick={() => setParam("layout", key !== "table" && key)}
                    sx={{
                      position: "relative",
                      width: { xs: 44, sm: 84 },
                      height: 32,
                      gap: 0.5,
                      borderRadius: 0.75,
                      fontSize: 13.5,
                      fontWeight: 500,
                      color: on ? "#fff" : "text.secondary",
                      transition: "color 200ms",
                    }}
                  >
                    <Icon size={16} />
                    <Box component="span" sx={{ display: { xs: "none", sm: "inline" } }}>{label}</Box>
                  </ButtonBase>
                );
              })}
            </Box>
            {/* a telecaller works on their leads here, but takes no copy of them along */}
            {me && !isTelecaller(me) && (
              <Button
                variant="outlined"
                aria-label={may("import.create") ? "Import / Export" : "Export"}
                title={may("import.create") ? "Import / Export" : "Export"}
                onClick={(e) => setCsvMenu(e.currentTarget)}
                aria-haspopup="menu"
                aria-expanded={Boolean(csvMenu)}
                sx={ICON_BUTTON}
              >
                <FileSpreadsheet size={18} />
              </Button>
            )}
            <Menu
              anchorEl={csvMenu}
              open={Boolean(csvMenu)}
              onClose={() => setCsvMenu(null)}
              anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
              transformOrigin={{ vertical: "top", horizontal: "right" }}
            >
              {/* exports what the list shows now: stage, filters and search applied */}
              <MenuItem
                disabled={loading || !rows.length}
                onClick={() => {
                  setCsvMenu(null);
                  exportLeads(rows, leadOptions);
                }}
              >
                <ListItemIcon>
                  <Download size={18} />
                </ListItemIcon>
                <ListItemText
                  primary={`Export ${rows.length} lead${rows.length === 1 ? "" : "s"}`}
                  secondary={`${[arrow?.label || "Leads", FOLLOW_UPS[view]?.label].filter(Boolean).join(", ")}, as a CSV file`}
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
            {layout !== "table" && newLead}
          </Stack>
        </Box>

        {/* What to do with the ticked leads */}
        {chosen.length > 0 && (
          <Stack
            direction="row"
            spacing={1}
            useFlexGap
            sx={{ alignItems: "center", flexWrap: "wrap", px: 2.5, py: 1.25, bgcolor: "var(--blue-soft)", borderBottom: 1, borderColor: "divider" }}
          >
            <Typography sx={{ fontWeight: 500, mr: 1 }}>{chosen.length} selected</Typography>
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
                ? leadOptions.lists.stages.map(({ value: st }) => (
                    <MenuItem key={st} onClick={() => bulkStage(st)}>
                      <StagePill stage={st} />
                    </MenuItem>
                  ))
                : byKind(owners, (o) => (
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
        ) : rows.length === 0 ? (
          <Stack spacing={1.5} sx={{ alignItems: "center", textAlign: "center", py: 8, px: 2 }}>
            <Target size={28} color="#9ca3af" />
            <Typography sx={{ fontWeight: 500 }}>
              {!leads.length ? (everyone ? "Add your first lead" : "No leads given to you yet") : view === "today" && !stage ? "No calls due today" : narrowed ? "Nothing matches" : "No leads here"}
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ maxWidth: 360 }}>
              {!leads.length
                ? everyone
                  ? `Use New lead to add one${may("import.create") ? ", or Import to bring your list in from a CSV file" : ""}.`
                  : "They show here once your admin gives you some. Use New lead to add your own."
                : view === "today" && !stage
                  ? "Every follow-up is done. Add a new lead, or choose Upcoming to get ahead."
                  : narrowed
                    ? "Try a different search or clear the filters."
                    : may("leads.create") ? "Add a lead with the New lead button." : "Leads given to you show here."}
            </Typography>
          </Stack>
        ) : board ? (
          <Box key={view} className="rise" sx={{ flex: "1 1 0", minHeight: 0, display: "flex", flexDirection: "column", p: 1.5 }}>
            <PipelineBoard columns={boardColumns} onMove={canUpdate ? moveLead : undefined} onOpen={open} />
          </Box>
        ) : calendar ? (
          <LeadCalendar leads={rows} only={kind} everyone={everyone} onOpen={open} onReschedule={canUpdate ? (lead, anchor) => setRescheduling({ lead, anchor }) : undefined} />
        ) : (
          <>
            <LeadTable
              key={`${stage} ${view} ${pageNo}`} // another page starts at its top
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
              widths={widths}
              onWidth={(key, px) => saveWidths(Object.fromEntries(Object.entries({ ...widths, [key]: px }).filter(([, w]) => w)))}
              onReschedule={canUpdate ? (lead, anchor) => setRescheduling({ lead, anchor }) : undefined}
              assign={{
                owners,
                canAssign,
                busy: rowBusy,
                onAssign: patchLead,
              }}
            />
            <Box component="ul" key={`list ${stage} ${view} ${pageNo}`} className="rise" sx={{ listStyle: "none", m: 0, p: 0, display: { lg: "none" } }}>
              {pageRows.map((l) => (
                <LeadRow key={l._id} lead={l} onOpen={() => open(l)} />
              ))}
            </Box>
            {/* Pages */}
            <Stack
              direction="row"
              useFlexGap
              sx={{ alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 1.5, mt: "auto", px: 1.5, py: 1.5, borderTop: 1, borderColor: "divider" }}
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

      <FollowUpPicker
        key={rescheduling ? rescheduling.lead._id : "closed"}
        anchorEl={rescheduling?.anchor || null}
        busy={rowBusy}
        onClose={() => setRescheduling(null)}
        onSave={reschedule}
      />

      {panelId && (
        <LeadPanel
          id={panelId}
          ids={sorted.map((l) => l._id)}
          onOpen={openId}
          onClose={closePanel}
          onChanged={() => load({ quiet: true })}
          onDeleted={(id) => {
            closePanel();
            drop([id]);
          }}
          owners={owners}
        />
      )}

      {/* Moving a lead to Lost needs a reason, one for all of them when there are several */}
      <Dialog open={bulkLost !== null} onClose={() => setBulkLost(null)} maxWidth="xs" fullWidth>
        <DialogTitle>{words.why}</DialogTitle>
        <DialogContent sx={{ pt: "8px !important" }}>
          <TextField select fullWidth label={words.reason} value={bulkLost || ""} onChange={(e) => setBulkLost(e.target.value)}>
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
            onClick={() => {
              if (!dropped) return runBulk({ action: "stage", stage: "lost", lostReason: bulkLost }, (n) => `${words.done}: ${plural(n)}`);
              setBulkLost(null);
              moveLead(dropped, "lost", bulkLost);
            }}
          >
            {words.lose}
            {!dropped && ` (${chosen.length})`}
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
