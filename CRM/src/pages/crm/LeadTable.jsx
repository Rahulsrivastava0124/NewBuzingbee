import { useRef, useState } from "react";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Button from "@mui/material/Button";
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
import { CalendarClock, Phone } from "lucide-react";
import { fmtDate } from "../../utils/format";
import { ACTIVITY_TYPES, TEMPERATURES, prettyPhone } from "./labels";
import StagePill from "./StagePill";
import useDialOnPhone from "./useDialOnPhone";
import { WhatsAppIcon } from "../../components/common";
import LeadMarks from "./LeadMarks";
import { AssignMenu, PersonIcons } from "./Assigned";
import { namesOf } from "./people";
import { isClosed } from "./pipelineStages";

const digits = (phone = "") => phone.replace(/\D/g, "");
const whatsappLink = (phone = "") => {
  const d = digits(phone);
  return `https://wa.me/${d.length === 10 ? `91${d}` : d}`;
};
// Whole days from today to a date: 0 today, negative when past
const daysFromToday = (date) => {
  const day = (d) => new Date(d).setHours(0, 0, 0, 0);
  return Math.round((day(date) - day(new Date())) / 86400000);
};
const TEMP_ORDER = ["hot", "warm", "cold", "not-qualified"];
const TEMP_DOT = { hot: "#dc2626", warm: "#f59e0b", cold: "#3b82f6", "not-qualified": "#9ca3af" };
const muted = (text) => (
  <Box component="span" sx={{ color: "text.disabled" }}>
    {text}
  </Box>
);

// Who works the lead, as icons. Managers give it to someone right in the cell
function AssignCell({ lead: l, owners, onAssign, canAssign, busy }) {
  const [anchor, setAnchor] = useState(null);
  if (!canAssign || !onAssign) return <PersonIcons lead={l} />;
  return (
    <Box onClick={(e) => e.stopPropagation()}>
      <ButtonBase
        onClick={(e) => setAnchor(e.currentTarget)}
        aria-label={`Assign ${l.businessName}${namesOf(l) && `, now ${namesOf(l)}`}`}
        aria-haspopup="menu"
        sx={{ p: 0.5, ml: -0.5, borderRadius: 1, "&:hover, &.Mui-focusVisible": { bgcolor: "action.hover" } }}
      >
        <PersonIcons lead={l} canAdd />
      </ButtonBase>
      <AssignMenu anchor={anchor} onClose={() => setAnchor(null)} lead={l} owners={owners} busy={busy} onAssign={onAssign} />
    </Box>
  );
}

// Every column a person can show. `sort` gives the value to sort by; `render` the cell.
// `options` are the lead master lists (source labels, ...).
// eslint-disable-next-line react-refresh/only-export-components
export const COLUMNS = [
  { key: "leadId", label: "Lead ID", sort: (l) => l.leadId || "~", render: (l) => l.leadId || muted("—") },
  { key: "contact", label: "Contact person", sort: (l) => l.contactPerson?.toLowerCase() || "~", render: (l) => l.contactPerson || muted("—") },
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
  { key: "stage", label: "Stage", sort: (l, o) => o.lists.stages.findIndex((st) => st.value === o.stageOf(l.stage)), render: (l) => <StagePill stage={l.stage} /> },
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
        <Box component="span" sx={{ whiteSpace: "nowrap", fontWeight: days <= 0 ? 500 : 400, color: days < 0 ? "error.main" : days === 0 ? "var(--amber)" : "text.secondary" }}>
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
    // a note can be long: it takes the width the other columns leave, and is cut with "...". With many
    // columns nothing is left: it keeps its least width and the table scrolls sideways
    sx: { width: "100%", minWidth: 170, maxWidth: 0, overflow: "hidden", textOverflow: "ellipsis" },
    sort: (l) => -new Date(l.activities?.[l.activities.length - 1]?.at || 0).getTime(),
    render: (l) => {
      const last = l.activities?.[l.activities.length - 1];
      if (!last) return muted("Not contacted yet");
      return (
        <Box component="span" title={last.note || ""} sx={{ display: "block", overflow: "hidden", textOverflow: "ellipsis" }}>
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

// Which column is which field that the company can rename or take away
const BUILTIN = { contact: "contactPerson", phone: "phone", email: "email", stage: "stage", temperature: "temperature", followUp: "nextFollowUpAt", source: "source", products: "services", industry: "industry" };
// The fixed columns plus one per (not hidden) custom lead field
// eslint-disable-next-line react-refresh/only-export-components
export const columnsFor = (options) => [
  ...COLUMNS.flatMap((c) => {
    const f = options.builtin(BUILTIN[c.key]);
    return !f ? [c] : f.removed || f.archived ? [] : [{ ...c, label: f.label }];
  }),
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
export const DEFAULT_COLUMNS = ["leadId", "assigned", "phone", "stage", "temperature", "followUpDue", "lastActivity"];

export const NAME_SORT = (l) => l.businessName?.toLowerCase() || "";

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
            sx={{ minWidth: 0, px: 1.25, py: 0.25, fontSize: 13, textTransform: "none", whiteSpace: "nowrap" }}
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
      {onReschedule && (
        <Tooltip title={l.nextFollowUpAt ? "Reschedule follow-up" : "Set follow-up"}>
          <IconButton size="small" onClick={(e) => onReschedule(l, e.currentTarget)} aria-label={`Reschedule follow-up for ${l.businessName}`} sx={{ color: "text.secondary" }}>
            <CalendarClock size={16} />
          </IconButton>
        </Tooltip>
      )}
    </Stack>
  );
}

// Actions stay in view at the right edge when the columns are wider than the screen
const PINNED = {
  position: "sticky",
  right: 0,
  zIndex: 1,
  bgcolor: "background.paper",
  boxShadow: "-1px 0 0 var(--mui-palette-divider)",
  "tbody tr:hover > &": { bgcolor: "var(--soft)" },
  "tbody .Mui-selected > &": { bgcolor: "var(--amber-soft)" },
};
// A column someone made wider or narrower: exactly that wide, what doesn't fit ends in "..."
const sized = (w) => (w ? { width: w, minWidth: w, maxWidth: w, overflow: "hidden", textOverflow: "ellipsis" } : undefined);
const clampWidth = (w) => Math.round(Math.min(700, Math.max(64, w)));

// The edge between two column names: drag it to make the column wider or narrower, press it twice
// for its own width again. Arrow keys work too. While dragging only the cells' styles change:
// a hundred rows drawn anew on every move would lag behind the mouse
function Grip({ col, label, width, onWidth }) {
  const drag = useRef(null);
  const start = (e) => {
    if (e.button) return;
    const th = e.currentTarget.closest("th");
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { x: e.clientX, from: th.offsetWidth, cells: [...th.closest("table").querySelectorAll(`[data-col="${CSS.escape(col)}"]`)] };
  };
  const move = (e) => {
    const d = drag.current;
    if (!d || (!d.to && Math.abs(e.clientX - d.x) < 3)) return; // a press that shook a little
    d.to = clampWidth(d.from + e.clientX - d.x);
    const { overflow, textOverflow, ...px } = sized(d.to);
    d.cells.forEach((c) => Object.assign(c.style, { overflow, textOverflow }, Object.fromEntries(Object.entries(px).map(([k, v]) => [k, `${v}px`]))));
  };
  const end = () => {
    if (drag.current?.to) onWidth(col, drag.current.to);
    drag.current = null;
  };
  const byKey = (e) => {
    const step = { ArrowLeft: -16, ArrowRight: 16 }[e.key];
    if (!step) return;
    e.preventDefault();
    onWidth(col, clampWidth(e.currentTarget.closest("th").offsetWidth + step));
  };
  return (
    <Box
      role="separator"
      tabIndex={0}
      aria-orientation="vertical"
      aria-label={`Width of ${label}`}
      aria-valuenow={width || 0}
      aria-valuetext={width ? `${width} pixels` : "Automatic"}
      title="Drag to change the width, double-click to reset"
      onPointerDown={start}
      onPointerMove={move}
      onPointerUp={end}
      onPointerCancel={end}
      onDoubleClick={() => onWidth(col, null)}
      onKeyDown={byKey}
      sx={{
        position: "absolute",
        top: 0,
        right: 0,
        bottom: 0,
        width: 10,
        cursor: "col-resize",
        touchAction: "none",
        "&::after": { content: '""', position: "absolute", top: 8, bottom: 8, right: 0, width: 3, bgcolor: "transparent", transition: "background-color 150ms" },
        "th:hover > &::after": { bgcolor: "var(--line-strong)" },
        "&:hover::after, &:active::after, &:focus-visible::after": { bgcolor: "info.main" },
        outline: "none",
        "@media print": { display: "none" },
      }}
    />
  );
}

const HEAD = { fontSize: 13, fontWeight: 500, color: "text.secondary", whiteSpace: "nowrap", bgcolor: "var(--soft)", py: 1.25 };

// Wide screens (lg and up): checkbox, lead name, then the columns the person picked
// widths: { column: px } for the ones they resized; onWidth(column, px or null for its own width)
// start: how many rows come before this page, so the serial numbers carry on across pages
export default function LeadTable({ rows, start = 0, columns, options, sort, onSort, selected, onToggle, onToggleAll, onOpen, openId, onReschedule, assign, widths, onWidth }) {
  // the ID comes before the name, where the serial number is for someone who hid it
  const withId = columns.includes("leadId");
  const shown = columnsFor(options).filter((c) => c.key !== "leadId" && columns.includes(c.key));
  // On a small laptop the usual six columns fit without the serial number and the note. With
  // more the table scrolls sideways anyway, so every ticked column is there
  const spare = shown.length === 6 && { "@media (max-width: 1399px)": { display: "none" } };
  const cellSx = (c) => ({ ...c.sx, ...(c.key === "lastActivity" && spare) });
  // props of every cell of a column that can be resized
  const cell = (key) => ({ "data-col": key, style: sized(widths[key]) });
  const allOn = rows.length > 0 && rows.every((l) => selected.has(l._id));
  const someOn = rows.some((l) => selected.has(l._id));
  const sortLabel = (key, label) => (
    <TableSortLabel active={sort?.key === key} direction={sort?.key === key ? sort.dir : "asc"} onClick={() => onSort(key)}>
      {label}
    </TableSortLabel>
  );
  return (
    <TableContainer className="rise" sx={{ display: { xs: "none", lg: "block" }, borderRadius: 0, overflow: "auto", "@media print": { overflow: "visible" }, "&&": { flexShrink: 1 }, minHeight: 0 }}>
      <Table
        size="small"
        stickyHeader
        sx={{
          "& td": { fontSize: 14.5, py: 1.25, whiteSpace: "nowrap", borderColor: "divider" },
          "& td, & th": { px: { lg: 1, xl: 1.5 } },
          "& td:not(:last-of-type), & th:not(:last-of-type)": { borderRight: 1, borderRightColor: "var(--line)" },
        }}
      >
        <TableHead>
          <TableRow>
            {/* no ticks for someone who can only look */}
            {onToggle && (
              <TableCell padding="checkbox" sx={{ ...HEAD, px: "8px !important" }}>
                <Checkbox
                  size="small"
                  checked={allOn}
                  indeterminate={someOn && !allOn}
                  onChange={() => onToggleAll(!allOn)}
                  slotProps={{ input: { "aria-label": "Select all leads on this page" } }}
                />
              </TableCell>
            )}
            {/* "1px" = as narrow as the text; a bare 1 means 100% in sx */}
            {withId ? (
              <TableCell sx={{ ...HEAD, width: "1px" }} {...cell("leadId")}>
                {sortLabel("leadId", "Lead ID")}
                <Grip col="leadId" label="Lead ID" width={widths.leadId} onWidth={onWidth} />
              </TableCell>
            ) : (
              <TableCell sx={{ ...HEAD, width: "1px", ...spare }}>S.No.</TableCell>
            )}
            <TableCell sx={HEAD} {...cell("name")}>
              {sortLabel("name", "Name")}
              <Grip col="name" label="Name" width={widths.name} onWidth={onWidth} />
            </TableCell>
            {shown.map((c) => (
              <TableCell key={c.key} sx={{ ...HEAD, ...cellSx(c) }} {...cell(c.key)}>
                {c.sort ? sortLabel(c.key, c.label) : c.label}
                <Grip col={c.key} label={c.label} width={widths[c.key]} onWidth={onWidth} />
              </TableCell>
            ))}
            <TableCell sx={{ ...HEAD, ...PINNED, zIndex: 3, width: "1px", bgcolor: "var(--soft)" }}>Actions</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {rows.map((l, i) => {
            const on = selected.has(l._id);
            return (
              <TableRow
                key={l._id}
                selected={on || openId === l._id}
                tabIndex={0}
                onClick={() => onOpen(l)}
                onKeyDown={(e) => e.key === "Enter" && e.target === e.currentTarget && onOpen(l)}
                sx={{ cursor: "pointer", "&:focus-visible": { outline: "2px solid", outlineColor: "primary.main", outlineOffset: -2 } }}
              >
                {onToggle && (
                  <TableCell padding="checkbox" sx={{ px: "8px !important" }} onClick={(e) => e.stopPropagation()}>
                    <Checkbox size="small" checked={on} onChange={() => onToggle(l._id)} slotProps={{ input: { "aria-label": `Select ${l.businessName}` } }} />
                  </TableCell>
                )}
                {withId ? (
                  <TableCell sx={{ color: "text.secondary", fontVariantNumeric: "tabular-nums" }} {...cell("leadId")}>{l.leadId || "—"}</TableCell>
                ) : (
                  <TableCell sx={{ color: "text.secondary", fontVariantNumeric: "tabular-nums", ...spare }}>#{start + i + 1}</TableCell>
                )}
                <TableCell sx={{ maxWidth: { lg: 180, xl: 260 } }} {...cell("name")}>
                  <Stack direction="row" sx={{ alignItems: "center", gap: 0.75 }}>
                    <Typography noWrap sx={{ fontWeight: 500, fontSize: 14.5 }} title={l.businessName}>
                      {l.businessName}
                    </Typography>
                    <LeadMarks lead={l} />
                  </Stack>
                </TableCell>
                {shown.map((c) => {
                  const value = c.render(l, options, assign);
                  return (
                    <TableCell key={c.key} sx={cellSx(c)} {...cell(c.key)} title={typeof value === "string" ? value : undefined}>
                      {value}
                    </TableCell>
                  );
                })}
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
