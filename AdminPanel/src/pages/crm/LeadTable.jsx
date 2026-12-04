import Box from "@mui/material/Box";
import Checkbox from "@mui/material/Checkbox";
import IconButton from "@mui/material/IconButton";
import Stack from "@mui/material/Stack";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import TableSortLabel from "@mui/material/TableSortLabel";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import { ArrowUpRight, MessageCircle, Phone, UserPlus } from "lucide-react";
import { dueLabel, fmtDate } from "../finance/format";
import { ACTIVITY_TYPES, TEMPERATURES } from "./labels";
import StagePill from "./StagePill";

const digits = (phone = "") => phone.replace(/\D/g, "");
const prettyPhone = (phone = "") => {
  const d = digits(phone).replace(/^91(?=\d{10}$)/, "");
  return d.length === 10 ? `${d.slice(0, 5)} ${d.slice(5)}` : phone;
};
const whatsappLink = (phone = "") => {
  const d = digits(phone);
  return `https://wa.me/${d.length === 10 ? `91${d}` : d}`;
};
const time = (d) => new Date(d).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });
const isClosed = (l) => l.stage === "won" || l.stage === "lost" || l.temperature === "not-qualified" || l.doNotContact;
const TEMP_ORDER = ["hot", "warm", "cold", "not-qualified"];
const TEMP_DOT = { hot: "#dc2626", warm: "#f59e0b", cold: "#3b82f6", "not-qualified": "#9ca3af" };
const muted = (text) => (
  <Box component="span" sx={{ color: "text.disabled" }}>
    {text}
  </Box>
);

// Every column a person can show. `sort` gives the value to sort by; `render` the cell.
// `options` are the lead master lists (source labels, ...).
// eslint-disable-next-line react-refresh/only-export-components
export const COLUMNS = [
  {
    key: "owner",
    label: "Lead owner",
    sort: (l) => l.owner?.username?.toLowerCase() || "~",
    render: (l) =>
      l.owner?.username ? (
        <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
          <Box sx={{ width: 22, height: 22, borderRadius: "50%", bgcolor: "primary.main", color: "primary.contrastText", fontSize: 11, fontWeight: 700, display: "grid", placeItems: "center", flexShrink: 0 }}>
            {l.owner.username[0].toUpperCase()}
          </Box>
          <span>{l.owner.username}</span>
        </Stack>
      ) : (
        <Stack direction="row" spacing={1} sx={{ alignItems: "center", color: "text.disabled" }}>
          <UserPlus size={15} />
          <span>Unassigned</span>
        </Stack>
      ),
  },
  {
    key: "phone",
    label: "Phone",
    render: (l) => (l.phone ? <Box component="span" sx={{ fontWeight: 500 }}>{prettyPhone(l.phone)}</Box> : muted("No phone")),
  },
  { key: "email", label: "Email", sort: (l) => l.email?.toLowerCase() || "~", render: (l) => l.email || muted("—") },
  { key: "contact", label: "Contact person", sort: (l) => l.contactPerson?.toLowerCase() || "~", render: (l) => l.contactPerson || muted("—") },
  { key: "stage", label: "Stage", sort: (l, o) => o.lists.stages.findIndex((st) => st.value === l.stage), render: (l) => <StagePill stage={l.stage} /> },
  {
    key: "temperature",
    label: "Temperature",
    sort: (l) => TEMP_ORDER.indexOf(l.temperature),
    render: (l) => (
      <Stack direction="row" spacing={0.75} sx={{ alignItems: "center" }}>
        <Box sx={{ width: 8, height: 8, borderRadius: "50%", bgcolor: TEMP_DOT[l.temperature] }} />
        <span>{TEMPERATURES[l.temperature]}</span>
      </Stack>
    ),
  },
  {
    key: "followUp",
    label: "Follow-up",
    sort: (l) => (l.nextFollowUpAt && !isClosed(l) ? new Date(l.nextFollowUpAt).getTime() : Infinity),
    render: (l) => {
      if (isClosed(l)) return muted("Closed");
      if (!l.nextFollowUpAt) return muted("Not set");
      const due = dueLabel(l.nextFollowUpAt);
      const late = /overdue/i.test(due);
      const today = /today/i.test(due);
      return (
        <span>
          {fmtDate(l.nextFollowUpAt)}
          <Box component="span" sx={{ ml: 0.75, fontSize: 13, fontWeight: late || today ? 600 : 400, color: late ? "error.main" : today ? "#b45309" : "text.secondary" }}>
            {due}
          </Box>
        </span>
      );
    },
  },
  { key: "source", label: "Lead source", sort: (l, o) => (o.sources[l.source] || l.source || "~").toLowerCase(), render: (l, o) => o.sources[l.source] || l.source || muted("—") },
  {
    key: "products",
    label: "Services",
    render: (l, o) => (l.services || []).map((v) => o.products[v] || v).join(", ") || muted("—"),
  },
  { key: "industry", label: "Industry", sort: (l) => l.industry?.toLowerCase() || "~", render: (l) => l.industry || muted("—") },
  {
    key: "lastActivity",
    label: "Last activity",
    sort: (l) => -new Date(l.activities?.[l.activities.length - 1]?.at || 0).getTime(),
    render: (l) => {
      const last = l.activities?.[l.activities.length - 1];
      if (!last) return muted("Not contacted yet");
      return (
        <Box component="span" title={last.note || ""} sx={{ display: "block", maxWidth: 200, overflow: "hidden", textOverflow: "ellipsis" }}>
          {last.note || ACTIVITY_TYPES[last.type]}
          <Box component="span" sx={{ color: "text.secondary", fontSize: 13 }}>
            {" "}
            · {fmtDate(last.at)}
          </Box>
        </Box>
      );
    },
  },
  {
    key: "created",
    label: "Created",
    sort: (l) => new Date(l.createdAt).getTime(),
    render: (l) =>
      l.createdAt ? (
        <span>
          {fmtDate(l.createdAt)}
          <Box component="span" sx={{ color: "text.secondary", fontSize: 13 }}>
            {" "}
            · {time(l.createdAt)}
          </Box>
        </span>
      ) : (
        muted("—")
      ),
  },
];
// A custom field value as text ("—" handled by the caller)
// eslint-disable-next-line react-refresh/only-export-components
export const customText = (field, value) =>
  value === undefined || value === null || value === "" ? "" : field.type === "date" ? fmtDate(value) : String(value);

// The fixed columns plus one per (not hidden) custom lead field
// eslint-disable-next-line react-refresh/only-export-components
export const columnsFor = (options) => [
  ...COLUMNS,
  ...options.lists.fields
    .filter((f) => !f.archived)
    .map((f) => ({
      key: `custom:${f.value}`,
      label: f.label,
      sort: (l) => l.custom?.[f.value] ?? (f.type === "number" ? Infinity : "~"),
      render: (l) => customText(f, l.custom?.[f.value]) || muted("—"),
    })),
];
// eslint-disable-next-line react-refresh/only-export-components
export const DEFAULT_COLUMNS = ["owner", "phone", "stage", "temperature", "followUp", "lastActivity", "created"];
 
export const NAME_SORT = (l) => l.businessName?.toLowerCase() || "";

// Last column, always shown: call, WhatsApp and open, without opening the lead first
function Actions({ lead: l, onOpen }) {
  const off = l.doNotContact || !l.phone;
  const why = l.doNotContact ? "Do not contact" : "No phone number";
  const stop = (e) => e.stopPropagation();
  return (
    <Stack direction="row" spacing={0.5} onClick={stop}>
      <Tooltip title={off ? why : `Call ${prettyPhone(l.phone)}`}>
        <span>
          <IconButton size="small" color="primary" disabled={off} href={off ? undefined : `tel:${digits(l.phone)}`} aria-label={`Call ${l.businessName}`}>
            <Phone size={15} />
          </IconButton>
        </span>
      </Tooltip>
      <Tooltip title={off ? why : "WhatsApp"}>
        <span>
          <IconButton
            size="small"
            color="success"
            disabled={off}
            href={off ? undefined : whatsappLink(l.phone)}
            target="_blank"
            rel="noopener noreferrer"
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
  );
}

// Actions stay in view at the right edge when the columns are wider than the screen
const PINNED = {
  position: "sticky",
  right: 0,
  zIndex: 1,
  bgcolor: "background.paper",
  boxShadow: "-1px 0 0 rgba(0,0,0,0.08)",
  "tr:hover > &": { bgcolor: "#f5f5f5" },
  ".Mui-selected > &": { bgcolor: "#fff7e6" },
};
const HEAD = { fontSize: 13, fontWeight: 600, color: "text.secondary", whiteSpace: "nowrap", bgcolor: "#fafafa", py: 1.25 };

// Wide screens (lg and up): checkbox, lead name, then the columns the person picked
export default function LeadTable({ rows, columns, options, sort, onSort, selected, onToggle, onToggleAll, onOpen, openId }) {
  const shown = columnsFor(options).filter((c) => columns.includes(c.key));
  const allOn = rows.length > 0 && rows.every((l) => selected.has(l._id));
  const someOn = rows.some((l) => selected.has(l._id));
  const sortLabel = (key, label) => (
    <TableSortLabel active={sort?.key === key} direction={sort?.key === key ? sort.dir : "asc"} onClick={() => onSort(key)}>
      {label}
    </TableSortLabel>
  );
  return (
    <TableContainer sx={{ display: { xs: "none", lg: "block" }, overflowX: "auto" }}>
      <Table
        size="small"
        sx={{
          "& td": { fontSize: 14.5, py: 1.25, whiteSpace: "nowrap", borderColor: "divider" },
          "& td, & th": { px: 1.5 },
          "& td:not(:last-of-type), & th:not(:last-of-type)": { borderRight: 1, borderRightColor: "#f1f1f1" },
        }}
      >
        <TableHead>
          <TableRow>
            <TableCell padding="checkbox" sx={{ ...HEAD, px: "8px !important" }}>
              <Checkbox
                size="small"
                checked={allOn}
                indeterminate={someOn && !allOn}
                onChange={() => onToggleAll(!allOn)}
                slotProps={{ input: { "aria-label": "Select all leads on this page" } }}
              />
            </TableCell>
            <TableCell sx={HEAD}>{sortLabel("name", "Name")}</TableCell>
            {shown.map((c) => (
              <TableCell key={c.key} sx={HEAD}>
                {c.sort ? sortLabel(c.key, c.label) : c.label}
              </TableCell>
            ))}
            <TableCell sx={{ ...HEAD, ...PINNED, width: 1, bgcolor: "#fafafa" }}>Actions</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {rows.map((l) => {
            const on = selected.has(l._id);
            return (
              <TableRow
                key={l._id}
                hover
                selected={on || openId === l._id}
                tabIndex={0}
                onClick={() => onOpen(l)}
                onKeyDown={(e) => e.key === "Enter" && e.target === e.currentTarget && onOpen(l)}
                sx={{ cursor: "pointer", "&:focus-visible": { outline: "2px solid", outlineColor: "primary.main", outlineOffset: -2 } }}
              >
                <TableCell padding="checkbox" sx={{ px: "8px !important" }} onClick={(e) => e.stopPropagation()}>
                  <Checkbox size="small" checked={on} onChange={() => onToggle(l._id)} slotProps={{ input: { "aria-label": `Select ${l.businessName}` } }} />
                </TableCell>
                <TableCell sx={{ maxWidth: 260 }}>
                  <Typography noWrap sx={{ fontWeight: 600, fontSize: 14.5 }} title={l.businessName}>
                    {l.businessName}
                  </Typography>
                  <Typography noWrap variant="caption" color="text.secondary" component="div">
                    {[l.leadId, l.contactPerson].filter(Boolean).join(" · ")}
                  </Typography>
                </TableCell>
                {shown.map((c) => (
                  <TableCell key={c.key}>{c.render(l, options)}</TableCell>
                ))}
                <TableCell sx={PINNED}>
                  <Actions lead={l} onOpen={onOpen} />
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </TableContainer>
  );
}
