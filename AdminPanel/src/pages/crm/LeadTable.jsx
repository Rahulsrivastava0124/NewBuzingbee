import { useState } from "react";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Button from "@mui/material/Button";
import Checkbox from "@mui/material/Checkbox";
import IconButton from "@mui/material/IconButton";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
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
import { CalendarClock, ChevronDown, Phone, UserPlus } from "lucide-react";
import { fmtDate } from "../finance/format";
import { ACTIVITY_TYPES, TEMPERATURES } from "./labels";
import StagePill from "./StagePill";
import useDialOnPhone from "./useDialOnPhone";

const digits = (phone = "") => phone.replace(/\D/g, "");
const prettyPhone = (phone = "") => {
  const d = digits(phone).replace(/^91(?=\d{10}$)/, "");
  return d.length === 10 ? `${d.slice(0, 5)} ${d.slice(5)}` : phone;
};
const whatsappLink = (phone = "") => {
  const d = digits(phone);
  return `https://wa.me/${d.length === 10 ? `91${d}` : d}`;
};
// Whole days from today to a date: 0 today, negative when past
const daysFromToday = (date) => {
  const day = (d) => new Date(d).setHours(0, 0, 0, 0);
  return Math.round((day(date) - day(new Date())) / 86400000);
};
const isClosed = (l) => l.stage === "won" || l.stage === "lost" || l.temperature === "not-qualified" || l.doNotContact;
const TEMP_ORDER = ["hot", "warm", "cold", "not-qualified"];
const TEMP_DOT = { hot: "#dc2626", warm: "#f59e0b", cold: "#3b82f6", "not-qualified": "#9ca3af" };
const muted = (text) => (
  <Box component="span" sx={{ color: "text.disabled" }}>
    {text}
  </Box>
);

// Who works the lead. Managers pick a person right in the cell; others just see the name.
function AssignCell({ lead: l, owners = [], onAssign, canAssign }) {
  const [anchor, setAnchor] = useState(null);
  const name = l.owner?.username;
  const who = name ? (
    <>
      <Box sx={{ width: 22, height: 22, borderRadius: "50%", bgcolor: "primary.main", color: "primary.contrastText", fontSize: 11, fontWeight: 700, display: "grid", placeItems: "center", flexShrink: 0 }}>
        {name[0].toUpperCase()}
      </Box>
      <span>{name}</span>
    </>
  ) : (
    <>
      <UserPlus size={15} />
      <span>{canAssign ? "Assign" : "Unassigned"}</span>
    </>
  );
  if (!canAssign || !onAssign) {
    return (
      <Stack direction="row" spacing={1} sx={{ alignItems: "center", color: name ? "inherit" : "text.disabled" }}>
        {who}
      </Stack>
    );
  }
  const current = String(l.owner?._id || l.owner || "");
  return (
    <Box onClick={(e) => e.stopPropagation()}>
      <ButtonBase
        onClick={(e) => setAnchor(e.currentTarget)}
        aria-label={`Assign ${l.businessName}${name ? `, now ${name}` : ""}`}
        sx={{ gap: 1, px: 0.75, py: 0.25, ml: -0.75, borderRadius: 1.5, fontSize: 14, color: name ? "text.primary" : "text.disabled", "&:hover": { bgcolor: "action.hover" } }}
      >
        {who}
        <ChevronDown size={14} />
      </ButtonBase>
      <Menu anchorEl={anchor} open={Boolean(anchor)} onClose={() => setAnchor(null)}>
        {owners.map((u) => (
          <MenuItem
            key={u._id}
            dense
            selected={u._id === current}
            onClick={() => {
              setAnchor(null);
              if (u._id !== current) onAssign(l, u);
            }}
          >
            {u.username}
          </MenuItem>
        ))}
        {!owners.length && <MenuItem disabled>No one to assign</MenuItem>}
      </Menu>
    </Box>
  );
}

// Every column a person can show. `sort` gives the value to sort by; `render` the cell.
// `options` are the lead master lists (source labels, ...).
// eslint-disable-next-line react-refresh/only-export-components
export const COLUMNS = [
  { key: "contact", label: "Contact person", sort: (l) => l.contactPerson?.toLowerCase() || "~", render: (l) => l.contactPerson || muted("—") },
  { key: "leadId", label: "Lead ID", sort: (l) => l.leadId || "~", render: (l) => l.leadId || muted("—") },
  {
    key: "assigned",
    label: "Assigned to",
    sort: (l) => l.owner?.username?.toLowerCase() || "~",
    render: (l, o, ctx) => <AssignCell lead={l} {...ctx} />,
  },
  {
    key: "phone",
    label: "Phone",
    render: (l) => (l.phone ? <Box component="span" sx={{ fontWeight: 500 }}>{prettyPhone(l.phone)}</Box> : muted("No phone")),
  },
  { key: "email", label: "Email", sort: (l) => l.email?.toLowerCase() || "~", render: (l) => l.email || muted("—") },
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
      return <Box component="span" sx={{ whiteSpace: "nowrap" }}>{fmtDate(l.nextFollowUpAt)}</Box>;
    },
  },
  {
    key: "followUpDue",
    label: "Due",
    sort: (l) => (l.nextFollowUpAt && !isClosed(l) ? new Date(l.nextFollowUpAt).getTime() : Infinity),
    render: (l) => {
      if (isClosed(l) || !l.nextFollowUpAt) return muted("—");
      const days = daysFromToday(l.nextFollowUpAt);
      const due = days === 0 ? "Today" : days === 1 ? "Tomorrow" : days > 1 ? `In ${days}d` : `${-days}d overdue`;
      return (
        <Box component="span" sx={{ whiteSpace: "nowrap", fontWeight: days <= 0 ? 600 : 400, color: days < 0 ? "error.main" : days === 0 ? "#b45309" : "text.secondary" }}>
          {due}
        </Box>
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
        </Box>
      );
    },
  },
  {
    key: "lastActivityAt",
    label: "Last contacted",
    sort: (l) => -new Date(l.activities?.[l.activities.length - 1]?.at || 0).getTime(),
    render: (l) => {
      const last = l.activities?.[l.activities.length - 1];
      return last ? fmtDate(last.at) : muted("—");
    },
  },
  {
    key: "created",
    label: "Created",
    sort: (l) => new Date(l.createdAt).getTime(),
    render: (l) => (l.createdAt ? fmtDate(l.createdAt) : muted("—")),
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
export const DEFAULT_COLUMNS = ["assigned", "phone", "stage", "temperature", "followUp", "followUpDue", "lastActivity", "lastActivityAt", "created"];
 
export const NAME_SORT = (l) => l.businessName?.toLowerCase() || "";

// WhatsApp logo (lucide has no brand icons)
const WhatsAppIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.64.07-.3-.15-1.26-.46-2.39-1.47-.88-.79-1.48-1.76-1.65-2.06-.17-.3-.02-.46.13-.6.13-.14.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48 0 1.46 1.07 2.88 1.21 3.07.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.7.63.71.23 1.36.2 1.87.12.57-.09 1.76-.72 2.01-1.41.25-.7.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35M12.05 21.5h-.01a9.4 9.4 0 0 1-4.8-1.32l-.34-.2-3.57.94.95-3.48-.22-.36a9.4 9.4 0 0 1-1.44-5.02c0-5.2 4.24-9.43 9.44-9.43 2.52 0 4.89.99 6.67 2.77a9.36 9.36 0 0 1 2.76 6.67c0 5.2-4.24 9.43-9.44 9.43m8.03-17.46A11.3 11.3 0 0 0 12.05.72C5.79.72.7 5.8.7 12.06c0 2 .52 3.95 1.52 5.67L.6 23.3l5.7-1.5a11.3 11.3 0 0 0 5.75 1.47h.01c6.25 0 11.35-5.09 11.35-11.35 0-3.03-1.18-5.88-3.33-8.03" />
  </svg>
);

// Last column, always shown: call, WhatsApp and reschedule the follow-up
function Actions({ lead: l, onReschedule }) {
  const dial = useDialOnPhone();
  const off = l.doNotContact || !l.phone;
  const why = l.doNotContact ? "Do not contact" : "No phone number";
  return (
    <Stack direction="row" spacing={0.5} onClick={(e) => e.stopPropagation()} sx={{ alignItems: "center" }}>
      <Tooltip title={off ? why : `Call ${prettyPhone(l.phone)} from your phone`}>
        <span>
          <Button
            size="small"
            variant="contained"
            disableElevation
            disabled={off}
            onClick={(e) => dial(l, e)}
            startIcon={<Phone size={14} />}
            aria-label={`Call ${l.businessName}`}
            sx={{ minWidth: 0, px: 1.25, py: 0.25, fontSize: 13, borderRadius: 1.5, textTransform: "none", whiteSpace: "nowrap" }}
          >
            Call
          </Button>
        </span>
      </Tooltip>
      <Tooltip title={off ? why : "WhatsApp"}>
        <span>
          <IconButton
            size="small"
            disabled={off}
            href={off ? undefined : whatsappLink(l.phone)}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`WhatsApp ${l.businessName}`}
            sx={{ color: "#25d366" }}
          >
            <WhatsAppIcon />
          </IconButton>
        </span>
      </Tooltip>
      <Tooltip title={l.nextFollowUpAt ? "Reschedule follow-up" : "Set follow-up"}>
        <IconButton size="small" onClick={(e) => onReschedule(l, e.currentTarget)} aria-label={`Reschedule follow-up for ${l.businessName}`} sx={{ color: "text.secondary" }}>
          <CalendarClock size={16} />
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
// start: how many rows come before this page, so the serial numbers carry on across pages
export default function LeadTable({ rows, start = 0, columns, options, sort, onSort, selected, onToggle, onToggleAll, onOpen, openId, onReschedule, assign }) {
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
            <TableCell sx={{ ...HEAD, width: 1, whiteSpace: "nowrap" }}>S.No.</TableCell>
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
          {rows.map((l, i) => {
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
                <TableCell sx={{ color: "text.secondary", fontVariantNumeric: "tabular-nums" }}>#{start + i + 1}</TableCell>
                <TableCell sx={{ maxWidth: 260 }}>
                  <Typography noWrap sx={{ fontWeight: 600, fontSize: 14.5 }} title={l.businessName}>
                    {l.businessName}
                  </Typography>
                </TableCell>
                {shown.map((c) => (
                  <TableCell key={c.key}>{c.render(l, options, assign)}</TableCell>
                ))}
                <TableCell sx={PINNED}>
                  <Actions lead={l} onReschedule={onReschedule} />
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </TableContainer>
  );
}
