import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Checkbox from "@mui/material/Checkbox";
import Chip from "@mui/material/Chip";
import IconButton from "@mui/material/IconButton";
import ListItemIcon from "@mui/material/ListItemIcon";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import Stack from "@mui/material/Stack";
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import { ChartColumn, Copy, Download, Ellipsis, Megaphone, Pencil, Play, Plus, Square, Trash2 } from "lucide-react";
import DataTable from "../components/DataTable";
import { useFeedback } from "../components/Feedback";
import { LoadingState, SearchField, TableToolbar, WhatsAppIcon } from "../components/common";
import { Panel } from "../components/parts";
import { crmAPI } from "../services/api";
import { downloadCsv } from "../services/csv";
import { useKeepFresh } from "../services/useKeepFresh";
import { fmtDate } from "../utils/format";
import { count } from "../utils/plan";
import useDemo from "../utils/useDemo";
import { demoJoined } from "./whatsapp/demoWhatsapp";
import useMay from "../utils/useMay";
import CampaignDialog from "./campaigns/CampaignDialog";
import Rate from "./campaigns/Rate";
import { DEMO, hasStarted, rateOf, STATUS } from "./campaigns/words";
import { filterSelect, ICON_BUTTON } from "./crm/filters";
import { fmtDateTime } from "./crm/labels";

const TABS = { all: "All campaigns", scheduled: "Scheduled", draft: "Drafts", completed: "Completed" };
const DATES = { 7: "Last 7 days", 30: "Last 30 days", 90: "Last 90 days", 365: "Last year" };
const STATUS_LABELS = Object.fromEntries(Object.entries(STATUS).map(([k, s]) => [k, s.label]));

// The day, and the time under it: narrow enough that no column is cut
const When = ({ at }) => (
  <Box sx={{ whiteSpace: "nowrap" }}>
    {fmtDate(at)}
    <Typography color="text.secondary" sx={{ fontSize: 13 }}>{new Date(at).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" })}</Typography>
  </Box>
);

// The three dots of a row
function RowMenu({ campaign: c, may, onDo }) {
  const [anchor, setAnchor] = useState(null);
  const started = hasStarted(c);
  const items = [
    started && ["report", "See report", <ChartColumn size={17} />],
    !started && may("campaigns.update") && ["edit", "Edit", <Pencil size={17} />],
    c.status === "stopped" && c.counts.waiting > 0 && may("campaigns.update") && ["resume", "Send to the rest", <Play size={17} />],
    c.status === "sending" && may("campaigns.update") && ["stop", "Stop", <Square size={17} />],
    c.status === "scheduled" && may("campaigns.update") && ["stop", "Move to drafts", <Square size={17} />],
    may("campaigns.create") && ["copy", "Make a copy", <Copy size={17} />],
    c.status !== "sending" && may("campaigns.delete") && ["remove", "Delete", <Trash2 size={17} />],
  ].filter(Boolean);
  if (!items.length) return null;
  return (
    <>
      <IconButton size="small" aria-label={`Options for ${c.name}`} aria-haspopup="menu" onClick={(e) => setAnchor(e.currentTarget)}>
        <Ellipsis size={18} />
      </IconButton>
      <Menu anchorEl={anchor} open={Boolean(anchor)} onClose={() => setAnchor(null)} anchorOrigin={{ vertical: "bottom", horizontal: "right" }} transformOrigin={{ vertical: "top", horizontal: "right" }}>
        {items.map(([key, label, icon]) => (
          <MenuItem
            key={label}
            onClick={() => {
              setAnchor(null);
              onDo(key, c);
            }}
            sx={key === "remove" ? { color: "error.main", "& svg": { color: "error.main" } } : undefined}
          >
            <ListItemIcon>{icon}</ListItemIcon>
            {label}
          </MenuItem>
        ))}
      </Menu>
    </>
  );
}

// WhatsApp offers to many leads: what was sent, what is planned, and what came of it
export default function Campaigns() {
  const navigate = useNavigate();
  const { admin } = useOutletContext();
  const { notify, confirm } = useFeedback();
  const may = useMay();
  const isDemo = useDemo();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [tab, setTab] = useState("all");
  const [status, setStatus] = useState("");
  const [days, setDays] = useState("");
  const [search, setSearch] = useState("");
  const [picked, setPicked] = useState([]);
  const [form, setForm] = useState(null); // what the dialog starts with

  const load = useCallback(() => crmAPI.campaigns().then((d) => (setData({ ...d, at: Date.now() }), setError("")), (e) => setError(e.message)), []);
  useEffect(() => {
    load();
  }, [load]);
  useKeepFresh(load, 15000);

  const all = data?.campaigns;
  const now = data?.at;
  const rows = useMemo(() => {
    const since = days ? now - Number(days) * 86400000 : 0;
    const words = search.trim().toLowerCase();
    return (all || []).filter(
      (c) =>
        (tab === "all" ? !status || c.status === status : c.status === tab) &&
        new Date(c.createdAt) >= since &&
        (!words || [c.name, c.template?.name].some((t) => t?.toLowerCase().includes(words))),
    );
  }, [all, now, tab, status, days, search]);

  if (error && !data) return <Alert severity="error">{error}</Alert>;
  if (!data) return <LoadingState text="Loading campaigns..." />;

  const none = !all.length;
  const demo = none && isDemo;
  // what has to come first, in place of the tabs
  const first = none && demoJoined() ? null : none && !data.included ? (
    <Panel
      title="Campaigns are in the Grow plan"
      hint="Send one WhatsApp message to many leads at once, now or at a time you pick, and see who read it and who replied."
      action={admin.isOwner && <Button variant="contained" onClick={() => navigate("/dashboard/plan")}>See plans</Button>}
      sx={{ mb: 1.5 }}
    />
  ) : none && !data.connected ? (
    <Panel
      title="Connect your WhatsApp number first"
      hint="Campaigns go from your own number."
      action={<Button variant="contained" onClick={() => navigate("/dashboard/whatsapp?tab=number")}>Open Channels</Button>}
      sx={{ mb: 1.5 }}
    />
  ) : null;
  if (first && !demo) return first;
  const canMake = may("campaigns.create") && data.included;

  const chosen = rows.filter((c) => picked.includes(c.id));
  const removing = async (list) => {
    const one = list.length === 1;
    if (!(await confirm({ title: one ? `Delete ${list[0].name}?` : `Delete ${count(list.length, "campaign")}?`, message: `${one ? "Its" : "Their"} report goes too, and this can't be undone. Messages already sent stay in Messages.`, confirmLabel: "Delete" }))) return;
    const results = await Promise.allSettled(list.map((c) => crmAPI.removeCampaign(c.id)));
    const failed = results.find((r) => r.status === "rejected");
    if (failed) notify(failed.reason.message, "error");
    else notify(one ? "Campaign deleted" : "Campaigns deleted", "success");
    setPicked([]);
    load();
  };
  const act = async (run, done) => {
    try {
      await run();
      notify(done, "success");
    } catch (e) {
      notify(e.message, "error");
    }
    load();
  };
  const onDo = (what, c) =>
    ({
      report: () => navigate(`/dashboard/campaigns/${c.id}`),
      edit: () => setForm(c),
      copy: () => setForm({ name: `${c.name} copy`.slice(0, 80), template: c.template, audience: c.audience, fills: c.fills }),
      stop: () => act(() => crmAPI.stopCampaign(c.id), c.status === "sending" ? "Campaign stopped" : "Moved to drafts"),
      resume: () => act(() => crmAPI.resumeCampaign(c.id), "Sending started again"),
      remove: () => removing([c]),
    })[what]();
  const openRow = (c) => (hasStarted(c) ? onDo("report", c) : may("campaigns.update") && data.included && onDo("edit", c));

  const exportRows = () =>
    downloadCsv(`campaigns-${new Date().toISOString().slice(0, 10)}.csv`, [
      ["Campaign", "Template", "Recipients", "Delivered", "Read", "Replied", "Failed", "Delivery rate", "Status", "Created"],
      ...(chosen.length ? chosen : rows).map((c) => {
        const n = hasStarted(c) ? c.counts : null;
        const rate = n && rateOf(n);
        return [c.name, c.template?.name, c.counts.people, n?.delivered, n?.read, n?.replied, n?.failed, rate == null ? "" : `${rate}%`, STATUS[c.status].label, fmtDateTime(c.createdAt)];
      }),
    ]);

  const number = (key, label, color) => ({
    key,
    label,
    align: "right",
    value: (c) => (hasStarted(c) ? c.counts[key] : null),
    render: (c) => (hasStarted(c) ? <Box component="span" sx={{ color: c.counts[key] ? color : undefined }}>{c.counts[key].toLocaleString("en-IN")}</Box> : "—"),
  });
  const allPicked = rows.length > 0 && chosen.length === rows.length;
  const columns = [
    {
      key: "pick",
      width: 44,
      mobile: "hide",
      sortable: false,
      label: <Checkbox size="small" checked={allPicked} indeterminate={chosen.length > 0 && !allPicked} onChange={() => setPicked(allPicked ? [] : rows.map((c) => c.id))} slotProps={{ input: { "aria-label": "Choose all" } }} sx={{ p: 0.5 }} />,
      render: (c) => (
        <Checkbox
          size="small"
          checked={picked.includes(c.id)}
          onClick={(e) => e.stopPropagation()}
          onChange={() => setPicked(picked.includes(c.id) ? picked.filter((id) => id !== c.id) : [...picked, c.id])}
          slotProps={{ input: { "aria-label": `Choose ${c.name}` } }}
          sx={{ p: 0.5 }}
        />
      ),
    },
    {
      key: "name",
      label: "Campaign name",
      mobile: "title",
      value: (c) => c.name,
      render: (c) => (
        <Stack direction="row" sx={{ alignItems: "center", gap: 1.25, minWidth: 180 }}>
          <WhatsAppIcon size={18} style={{ flex: "none", color: "#16a34a" }} />
          <Typography component="span" sx={{ fontSize: 14, fontWeight: 500, overflowWrap: "anywhere" }}>{c.name}</Typography>
        </Stack>
      ),
    },
    { key: "people", label: "Recipients", align: "right", value: (c) => c.counts.people, render: (c) => c.counts.people.toLocaleString("en-IN") },
    number("delivered", "Delivered"),
    number("read", "Read"),
    number("replied", "Replied"),
    number("failed", "Failed", "error.main"),
    { key: "rate", label: "Delivery rate", value: (c) => (hasStarted(c) ? rateOf(c.counts) : null), render: (c) => (hasStarted(c) ? <Rate value={rateOf(c.counts)} /> : "—") },
    {
      key: "status",
      label: "Status",
      value: (c) => STATUS[c.status].label,
      render: (c) => (
        <Box>
          <Chip size="small" {...STATUS[c.status]} />
          {(c.problem || (c.status === "scheduled" && c.sendAt)) && (
            <Typography color={c.problem ? "error" : "text.secondary"} sx={{ mt: 0.5, fontSize: 13 }}>
              {c.problem || <span style={{ whiteSpace: "nowrap" }}>{fmtDateTime(c.sendAt)}</span>}
            </Typography>
          )}
        </Box>
      ),
    },
    { key: "createdAt", label: "Created", value: (c) => c.createdAt, render: (c) => <When at={c.createdAt} /> },
  ];

  return (
    <Box>
      {first || <Stack direction="row" sx={{ flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 1.5, mb: 1.5 }}>
        <ToggleButtonGroup
          exclusive
          value={tab}
          onChange={(_, v) => v && (setTab(v), setStatus(""), setPicked([]))}
          aria-label="Campaigns"
          sx={{ width: { xs: "100%", sm: "auto" }, "& button": { flex: { xs: "1 1 40%", sm: "none" }, px: { xs: 0.5, sm: 2 } } }}
        >
          {Object.entries(TABS).map(([key, label]) => (
            <ToggleButton key={key} value={key}>
              {`${label} (${key === "all" ? all.length : all.filter((c) => c.status === key).length})`}
            </ToggleButton>
          ))}
        </ToggleButtonGroup>
        {canMake && data.connected && (
          <Button variant="contained" startIcon={<Plus />} onClick={() => setForm({})} sx={{ width: { xs: "100%", sm: "auto" } }}>
            New campaign
          </Button>
        )}
        {/* what is missing sits where the button would be */}
        {(!data.included || !data.connected) && (
          <Stack direction="row" sx={{ alignItems: "center", gap: 1.5 }}>
            <Typography color="text.secondary" sx={{ fontSize: 14 }}>
              {data.included ? "WhatsApp is not connected, so nothing goes out" : "New campaigns are in the Grow plan"}
            </Typography>
            {(data.included || admin.isOwner) && (
              <Button variant="contained" onClick={() => navigate(data.included ? "/dashboard/whatsapp?tab=number" : "/dashboard/plan")} sx={{ flex: "none" }}>
                {data.included ? "Connect" : "See plans"}
              </Button>
            )}
          </Stack>
        )}
      </Stack>}

      <DataTable
        rows={demo ? [DEMO.campaign] : rows}
        columns={demo ? columns.filter((c) => !["pick", "createdAt"].includes(c.key)) : columns}
        getRowId={(c) => c.id}
        minWidth={1120}
        countLabel="campaigns"
        onRowClick={openRow}
        toolbar={demo ? <TableToolbar title="Example campaign" /> : (
          <Stack direction="row" sx={{ flexWrap: "wrap", alignItems: "center", gap: 1.5 }}>
            {tab === "all" && filterSelect("Status", status, setStatus, STATUS_LABELS, 150)}
            {filterSelect("Created", days, setDays, DATES, 150, "All time")}
            <SearchField value={search} onChange={setSearch} placeholder="Search campaigns" sx={{ flex: "1 1 200px", maxWidth: { sm: 320 } }} />
            <Stack direction="row" sx={{ gap: 1.5, ml: "auto" }}>
              {chosen.length > 0 && may("campaigns.delete") && (
                <Button variant="outlined" color="error" startIcon={<Trash2 />} onClick={() => removing(chosen)}>
                  {`Delete ${chosen.length}`}
                </Button>
              )}
              <Tooltip title={chosen.length ? `Export ${chosen.length}` : "Export"}>
                <span>
                  <Button variant="outlined" aria-label="Export" onClick={exportRows} disabled={!rows.length} sx={ICON_BUTTON}>
                    <Download size={18} />
                  </Button>
                </span>
              </Tooltip>
            </Stack>
          </Stack>
        )}
        empty={
          none
            ? { icon: <Megaphone />, title: "No campaigns yet", text: "Choose a template and which leads get it. It goes only to people who said yes to offers." }
            : { icon: <Megaphone />, title: "No campaign here", text: "Change the filters to see others." }
        }
        actions={demo ? undefined : (c) => <RowMenu campaign={c} may={(p) => may(p) && (data.included || p === "campaigns.delete")} onDo={onDo} />}
      />
      {form && (
        <CampaignDialog
          start={form}
          onClose={() => setForm(null)}
          onDone={() => {
            setForm(null);
            load();
          }}
        />
      )}
    </Box>
  );
}
