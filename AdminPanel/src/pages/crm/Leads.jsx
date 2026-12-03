import { useCallback, useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import ButtonBase from "@mui/material/ButtonBase";
import IconButton from "@mui/material/IconButton";
import LinearProgress from "@mui/material/LinearProgress";
import ListItemIcon from "@mui/material/ListItemIcon";
import ListItemText from "@mui/material/ListItemText";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import TextField from "@mui/material/TextField";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import {
  Archive,
  ArrowUpRight,
  CalendarClock,
  ChevronDown,
  Download,
  FileSpreadsheet,
  Layers,
  MessageCircle,
  Phone,
  PhoneCall,
  Plus,
  RefreshCw,
  Target,
  Upload,
} from "lucide-react";
import { adminAPI, canUseCrm, leadAPI } from "../../services/api";
import { useFeedback } from "../../components/Feedback";
import { LoadingState, SearchField } from "../../components/common";
import { dueLabel, fmtDate } from "../finance/format";
import LeadForm from "./LeadForm";
import ImportLeadsDialog from "./LeadImport";
import { exportLeads } from "./leadCsv";
import { ACTIVITY_TYPES, STAGES, TEMPERATURES } from "./labels";
import { useLeadOptions } from "./useLeadOptions";

const INK = "#111827";
const PAGE = 50;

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

// The caller's views. "To call today" is the working queue: overdue first, then hottest.
// Each has its own colour (accent for the icon and underline, a tint for the count)
const TABS = [
  {
    key: "today",
    label: "To call today",
    icon: PhoneCall,
    tone: { accent: "#f5a623", fg: "#92400e", bg: "#fef3c7" },
    test: (l, end) => dueBy(l, end),
    sort: byFollowUp,
  },
  {
    key: "upcoming",
    label: "Upcoming",
    icon: CalendarClock,
    tone: { accent: "#3b82f6", fg: "#1e40af", bg: "#dbeafe" },
    test: (l, end) => !isClosed(l) && !dueBy(l, end),
    sort: byFollowUp,
  },
  {
    key: "open",
    label: "All open",
    icon: Layers,
    tone: { accent: "#10b981", fg: "#065f46", bg: "#d1fae5" },
    test: (l) => !isClosed(l),
    sort: byFollowUp,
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
    <Paper sx={{ p: { xs: 2, md: 3 }, mt: 3 }}>
      <Stack direction="row" spacing={1} sx={{ alignItems: "baseline", mb: 2 }}>
        <Typography variant="h6">This week</Typography>
        <Typography variant="body2" color="text.secondary">
          since {fmtDate(week.from)}
        </Typography>
      </Stack>
      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr", lg: "repeat(4, 1fr)" }, gap: 2.5 }}>
        {TARGET_ROWS.map(([key, label, goalText]) => {
          const value = week[key];
          const goal = targets[key];
          const pct = Math.min(100, goal ? (value / goal) * 100 : 0);
          const isPct = key === "followUps";
          return (
            <Box key={key}>
              <Stack direction="row" sx={{ justifyContent: "space-between", mb: 0.75, gap: 1 }}>
                <Typography variant="body2" color="text.secondary">
                  {label}
                </Typography>
                <Typography variant="body2" sx={{ fontWeight: 700, whiteSpace: "nowrap" }}>
                  {isPct ? `${value}%` : value}
                  <Box component="span" sx={{ color: "text.secondary", fontWeight: 400 }}>
                    {" "}
                    of {goalText || goal}
                  </Box>
                </Typography>
              </Stack>
              <LinearProgress
                variant="determinate"
                value={pct}
                color={pct >= 100 ? "success" : "primary"}
                sx={{ height: 6, borderRadius: 1, bgcolor: "#f4f4f5" }}
              />
              {isPct && (
                <Typography variant="caption" color="text.secondary">
                  {week.followUpsDone} done, {week.followUpsOverdue} overdue
                </Typography>
              )}
            </Box>
          );
        })}
      </Box>
    </Paper>
  );
}

// Wide screens: one column per fact, under a solid header
const TEMP_CHIP = {
  hot: { fg: "#b91c1c", bg: "#fee2e2" },
  warm: { fg: "#b45309", bg: "#fef3c7" },
  cold: { fg: "#1d4ed8", bg: "#dbeafe" },
  "not-qualified": { fg: "#4b5563", bg: "#f3f4f6" },
};
const HEAD_CELL = {
  bgcolor: INK,
  color: "#fff",
  fontSize: 14,
  fontWeight: 600,
  whiteSpace: "nowrap",
  borderBottom: 0,
  py: 1.25,
};
// shares of the row (fixed layout), so every column keeps its room at any width
const COLUMNS = [
  ["Lead", { width: "17%" }],
  ["Contact", { width: "12%" }],
  ["Phone", { width: "10%" }],
  ["Temperature", { width: "9%" }],
  ["Stage", { width: "10%" }],
  ["Follow-up", { width: "11%" }],
  ["Last activity", { width: "15%" }],
  ["Owner", { width: "9%" }],
  ["Actions", { width: 132, textAlign: "center" }],
];

function LeadTable({ rows, onOpen }) {
  const stop = (e) => e.stopPropagation();
  return (
    <TableContainer sx={{ display: { xs: "none", md: "block" } }}>
      <Table sx={{ minWidth: 1100, tableLayout: "fixed", "& td": { fontSize: 15, py: 1.5, verticalAlign: "middle" } }}>
        <TableHead>
          <TableRow>
            {COLUMNS.map(([label, sx]) => (
              <TableCell key={label} sx={{ ...HEAD_CELL, ...sx }}>
                {label}
              </TableCell>
            ))}
          </TableRow>
        </TableHead>
        <TableBody>
          {rows.map((l) => {
            const last = l.activities?.[l.activities.length - 1];
            const due = l.nextFollowUpAt && !isClosed(l) ? dueLabel(l.nextFollowUpAt) : "";
            const late = /overdue/i.test(due);
            const today = /today/i.test(due);
            const temp = TEMP_CHIP[l.temperature] || TEMP_CHIP.cold;
            return (
              <TableRow
                key={l._id}
                hover
                tabIndex={0}
                onClick={() => onOpen(l)}
                onKeyDown={(e) => e.key === "Enter" && onOpen(l)}
                sx={{
                  cursor: "pointer",
                  "&:nth-of-type(even)": { bgcolor: "#fafafa" },
                  "&:focus-visible": { outline: "2px solid", outlineColor: "primary.main", outlineOffset: -2 },
                }}
              >
                <TableCell>
                  <Typography sx={{ fontWeight: 600, fontSize: 15 }} noWrap title={l.businessName}>
                    {l.businessName}
                  </Typography>
                </TableCell>
                <TableCell>
                  <Typography sx={{ fontSize: 15 }} noWrap>
                    {l.contactPerson || <Box component="span" sx={{ color: "text.disabled" }}>—</Box>}
                  </Typography>
                  <Typography variant="caption" sx={{ fontSize: 13 }} color="text.secondary" noWrap component="div">
                    {l.industry || " "}
                  </Typography>
                </TableCell>
                <TableCell>
                  {l.phone ? (
                    <Typography sx={{ fontSize: 15, fontWeight: 600, whiteSpace: "nowrap" }}>{prettyPhone(l.phone)}</Typography>
                  ) : (
                    <Typography sx={{ fontSize: 15 }} color="text.disabled">
                      No phone
                    </Typography>
                  )}
                </TableCell>
                <TableCell>
                  <Box
                    component="span"
                    sx={{ px: 1, py: 0.25, borderRadius: 1, fontSize: 13, fontWeight: 700, color: temp.fg, bgcolor: temp.bg, whiteSpace: "nowrap" }}
                  >
                    {TEMPERATURES[l.temperature]}
                  </Box>
                </TableCell>
                <TableCell sx={{ whiteSpace: "nowrap" }}>{STAGES[l.stage]}</TableCell>
                <TableCell>
                  {due ? (
                    <>
                      <Typography sx={{ fontSize: 15 }}>{fmtDate(l.nextFollowUpAt)}</Typography>
                      <Typography
                        variant="caption"
                        sx={{ fontSize: 13, fontWeight: late || today ? 700 : 400, color: late ? "error.main" : today ? "#b45309" : "text.secondary" }}
                      >
                        {due}
                      </Typography>
                    </>
                  ) : (
                    <Typography sx={{ fontSize: 15 }} color="text.disabled">
                      {isClosed(l) ? "Closed" : "Not set"}
                    </Typography>
                  )}
                </TableCell>
                <TableCell>
                  {last ? (
                    <>
                      <Typography sx={{ fontSize: 15 }} noWrap title={last.note || ACTIVITY_TYPES[last.type]}>
                        {last.note || ACTIVITY_TYPES[last.type]}
                      </Typography>
                      <Typography variant="caption" sx={{ fontSize: 13 }} color="text.secondary" noWrap component="div">
                        {ago(last.at)}
                        {last.byName ? ` by ${last.byName}` : ""}
                      </Typography>
                    </>
                  ) : (
                    <Typography sx={{ fontSize: 15 }} color="text.disabled">
                      Not contacted yet
                    </Typography>
                  )}
                </TableCell>
                <TableCell>
                  <Typography sx={{ fontSize: 15 }} noWrap>
                    {l.owner?.username || "—"}
                  </Typography>
                </TableCell>
                {/* Call, WhatsApp and open, together; calling is off for do-not-contact leads */}
                <TableCell align="center" onClick={stop}>
                  <Stack direction="row" spacing={0.5} sx={{ justifyContent: "center" }}>
                    <Tooltip title={l.doNotContact ? "Do not contact" : l.phone ? "Call" : "No phone number"}>
                      <span>
                        <IconButton
                          size="small"
                          color="primary"
                          href={l.phone && !l.doNotContact ? `tel:${digits(l.phone)}` : undefined}
                          disabled={!l.phone || l.doNotContact}
                          aria-label={`Call ${l.businessName}`}
                        >
                          <Phone size={15} />
                        </IconButton>
                      </span>
                    </Tooltip>
                    <Tooltip title={l.doNotContact ? "Do not contact" : l.phone ? "WhatsApp" : "No phone number"}>
                      <span>
                        <IconButton
                          size="small"
                          color="success"
                          href={l.phone && !l.doNotContact ? whatsappLink(l.phone) : undefined}
                          target="_blank"
                          rel="noopener noreferrer"
                          disabled={!l.phone || l.doNotContact}
                          aria-label={`WhatsApp ${l.businessName}`}
                        >
                          <MessageCircle size={15} />
                        </IconButton>
                      </span>
                    </Tooltip>
                    <Tooltip title="Open lead">
                      <IconButton size="small" color="info" onClick={() => onOpen(l)} aria-label={`Open ${l.businessName}`}>
                        <ArrowUpRight size={15} />
                      </IconButton>
                    </Tooltip>
                  </Stack>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </TableContainer>
  );
}

// Phones: one card per lead
function LeadRow({ lead, onOpen }) {
  const last = lead.activities?.[lead.activities.length - 1];
  const due = lead.nextFollowUpAt ? dueLabel(lead.nextFollowUpAt) : "";
  const late = /overdue/i.test(due);
  const today = /today/i.test(due);
  const stop = (e) => e.stopPropagation();
  return (
    <Box
      component="li"
      role="link"
      tabIndex={0}
      onClick={onOpen}
      onKeyDown={(e) => e.key === "Enter" && onOpen()}
      sx={{
        display: "grid",
        gridTemplateColumns: { xs: "1fr auto", md: "minmax(0, 2.2fr) minmax(0, 1.4fr) minmax(0, 1fr) minmax(0, 1.8fr)" },
        gap: { xs: 1, md: 2.5 },
        alignItems: "center",
        px: { xs: 2, md: 2.5 },
        py: 1.75,
        cursor: "pointer",
        borderTop: 1,
        borderColor: "divider",
        "&:first-of-type": { borderTop: 0 },
        "&:hover": { bgcolor: "#fafafa" },
        "&:focus-visible": { outline: "2px solid", outlineColor: "primary.main", outlineOffset: -2 },
      }}
    >
      {/* Who */}
      <Stack direction="row" spacing={1.5} sx={{ alignItems: "center", minWidth: 0 }}>
        <Tooltip title={TEMPERATURES[lead.temperature]}>
          <Box
            aria-label={TEMPERATURES[lead.temperature]}
            sx={{ width: 10, height: 10, borderRadius: "50%", flexShrink: 0, bgcolor: TEMP_DOT[lead.temperature] }}
          />
        </Tooltip>
        <Box sx={{ minWidth: 0 }}>
          <Typography sx={{ fontWeight: 600 }} noWrap>
            {lead.businessName}
          </Typography>
          <Typography variant="body2" color="text.secondary" noWrap>
            {[lead.contactPerson, lead.industry, lead.owner?.username && `owned by ${lead.owner.username}`]
              .filter(Boolean)
              .join(", ")}
          </Typography>
        </Box>
      </Stack>

      {/* Reach them: one tap, without opening the lead */}
      <Stack direction="row" spacing={0.5} sx={{ alignItems: "center", justifySelf: { xs: "end", md: "start" }, gridRow: { xs: "1", md: "auto" }, gridColumn: { xs: "2", md: "auto" } }}>
        {lead.phone && !lead.doNotContact ? (
          <>
            <Typography sx={{ fontWeight: 600, mr: 0.5, display: { xs: "none", md: "block" }, whiteSpace: "nowrap" }}>
              {prettyPhone(lead.phone)}
            </Typography>
            <Tooltip title={`Call ${prettyPhone(lead.phone)}`}>
              <IconButton size="small" color="primary" href={`tel:${digits(lead.phone)}`} onClick={stop} aria-label={`Call ${lead.businessName}`}>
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
                <MessageCircle size={16} />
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
      <Box sx={{ minWidth: 0, display: { xs: "flex", md: "block" }, gap: 1, gridColumn: { xs: "1 / -1", md: "auto" } }}>
        <Typography variant="body2" sx={{ fontWeight: 500 }} noWrap>
          {STAGES[lead.stage]}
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
      <Box sx={{ minWidth: 0, gridColumn: { xs: "1 / -1", md: "auto" } }}>
        {last ? (
          <>
            <Typography variant="body2" noWrap>
              {last.note || ACTIVITY_TYPES[last.type]}
            </Typography>
            <Typography variant="caption" color="text.secondary" noWrap component="div">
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
    sx={{ flex: { xs: "1 1 calc(50% - 6px)", sm: "0 1 160px" } }}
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
  const { notify } = useFeedback();
  const [me, setMe] = useState(null);
  const [owners, setOwners] = useState([]);
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [tab, setTab] = useState("today");
  const [shown, setShown] = useState(PAGE);
  const [filters, setFilters] = useState({ temperature: "", stage: "", owner: "" });
  // Prefilled lead from "Convert to lead" on the Enquiries page
  const [creating, setCreating] = useState(location.state?.prefill || null);
  const [importing, setImporting] = useState(false);
  const [csvMenu, setCsvMenu] = useState(null);
  const leadOptions = useLeadOptions();
  const isManager = me?.role === "super" || me?.role === "admin";

  useEffect(() => {
    adminAPI
      .getProfile()
      .then((res) => setMe(res?.admin || null))
      .catch(() => {});
    adminAPI
      .listUsers()
      // only people who can open the CRM can own a lead
      .then((list) => setOwners(list.filter(canUseCrm)))
      .catch(() => {});
  }, []);

  // ponytail: loads every lead in scope and filters in the browser; page it on the server past a few thousand
  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await leadAPI.getAll();
      setLeads(res.leads || []);
    } catch (err) {
      notify(err.message || "Could not load leads", "error");
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    load();
  }, [load]);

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
  const queue = tabs[0].rows;

  const setFilter = (k) => (v) => {
    setFilters((f) => ({ ...f, [k]: v }));
    setShown(PAGE);
  };
  const open = (l) => navigate(`/dashboard/crm/leads/${l._id}`);

  return (
    <Box sx={{ maxWidth: 1280 }}>
      <Paper sx={{ overflow: "hidden" }}>
        {/* One bar: the views on the left, what you can do with them on the right */}
        <Box
          sx={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            columnGap: 2,
            rowGap: 1,
            borderBottom: 1,
            borderColor: "divider",
            pl: 1,
            pr: { xs: 1, md: 2 },
            pb: { xs: 1, lg: 0 },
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
                    setShown(PAGE);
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
                    "&:hover": { color: INK, bgcolor: "#fafafa" },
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
                      borderRadius: 1,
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
              alignItems: "center",
              gap: 1,
              flexWrap: "wrap",
              ml: { xs: 1, lg: 0 },
              // narrow screens: the actions get their own line and share it evenly
              width: { xs: "calc(100% - 8px)", lg: "auto" },
              "& > .MuiButton-root": { flex: { xs: "1 1 auto", lg: "0 0 auto" } },
            }}
          >
            <Tooltip title="Reload">
              <span>
                <IconButton aria-label="Reload leads" onClick={load} disabled={loading}>
                  <RefreshCw size={18} />
                </IconButton>
              </span>
            </Tooltip>
            <Button
              variant="outlined"
              startIcon={<FileSpreadsheet size={16} />}
              endIcon={<ChevronDown size={16} />}
              onClick={(e) => setCsvMenu(e.currentTarget)}
              aria-haspopup="menu"
              aria-expanded={Boolean(csvMenu)}
            >
              Import / Export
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
            </Menu>
            <Button variant="outlined" startIcon={<Plus size={16} />} onClick={() => setCreating({})}>
              New lead
            </Button>
            <Button
              variant="contained"
              startIcon={<PhoneCall size={18} />}
              disabled={!queue.length}
              onClick={() => open(queue[0])}
            >
              Start calling
            </Button>
          </Stack>
        </Box>

        {/* Find and narrow down */}
        <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1.5, alignItems: "center", p: { xs: 2, md: 2.5 }, borderBottom: 1, borderColor: "divider" }}>
          <SearchField
            value={search}
            onChange={(v) => {
              setSearch(v);
              setShown(PAGE);
            }}
            placeholder="Search by name or number"
            sx={{ flex: { xs: "1 1 100%", sm: "1 1 220px" }, maxWidth: { sm: 320 } }}
          />
          {filterSelect("Temperature", filters.temperature, setFilter("temperature"), TEMPERATURES)}
          {filterSelect("Stage", filters.stage, setFilter("stage"), STAGES)}
          {isManager &&
            filterSelect("Owner", filters.owner, setFilter("owner"), Object.fromEntries(owners.map((u) => [u._id, u.username])))}
        </Box>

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
                  : "Add a lead with the New lead button."}
            </Typography>
          </Stack>
        ) : (
          <>
            <LeadTable rows={current.rows.slice(0, shown)} onOpen={open} />
            <Box component="ul" sx={{ listStyle: "none", m: 0, p: 0, display: { md: "none" } }}>
              {current.rows.slice(0, shown).map((l) => (
                <LeadRow key={l._id} lead={l} onOpen={() => open(l)} />
              ))}
            </Box>
            {current.rows.length > shown && (
              <Box sx={{ p: 2, textAlign: "center", borderTop: 1, borderColor: "divider" }}>
                <Button onClick={() => setShown((n) => n + PAGE)}>
                  Show {Math.min(PAGE, current.rows.length - shown)} more
                </Button>
              </Box>
            )}
          </>
        )}
      </Paper>

      <WeeklyTargets owner={filters.owner} />

      {importing && <ImportLeadsDialog onClose={() => setImporting(false)} onImported={load} />}

      {creating && (
        <LeadForm
          lead={creating}
          owners={owners}
          canAssign={isManager}
          onClose={() => {
            setCreating(null);
            navigate(location.pathname, { replace: true, state: null });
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
