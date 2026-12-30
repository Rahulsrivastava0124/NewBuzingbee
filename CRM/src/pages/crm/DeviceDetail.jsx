import { useEffect, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Drawer from "@mui/material/Drawer";
import IconButton from "@mui/material/IconButton";
import Link from "@mui/material/Link";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { ArrowLeft, Clock, Mic, PhoneCall, PhoneIncoming, PhoneMissed, PhoneOutgoing, UserPlus, X } from "lucide-react";
import { adminAPI, hasAccess, mobileAPI } from "../../services/api";
import { useKeepFresh } from "../../services/useKeepFresh";
import { useSlideOut } from "../../services/useSlideOut";
import useMay from "../../utils/useMay";
import { LoadingState, PageHeader, SummaryCard, SummaryRow } from "../../components/common";
import DataTable from "../../components/DataTable";
import LeadCalls from "./LeadCalls";
import LeadPanel from "./LeadPanel";
import { androidText, CALL_RESULTS, callDuration, fmtDateTime, prettyPhone } from "./labels";

const ICONS = { outbound: PhoneOutgoing, inbound: PhoneIncoming, missed: PhoneMissed };
const PAGE = 200;
const NONE = { numbers: 0, reached: 0, calls: 0, seconds: 0, recordings: 0 };
const plural = (n) => `${n} call${n === 1 ? "" : "s"}`;
const STATUS = {
  ok: { label: "OK", color: "success" },
  attention: { label: "Needs attention", color: "warning" },
  offline: { label: "Offline", color: "error" },
  never: { label: "Not reporting", color: "default" },
  revoked: { label: "Revoked", color: "default" },
};

const COLUMNS = [
  { key: "startedAt", label: "Last call", mobile: "subtitle", value: (n) => new Date(n.startedAt).getTime(), render: (n) => fmtDateTime(n.startedAt) },
  {
    key: "lead",
    label: "Lead",
    value: (n) => n.lead?.businessName || "",
    render: (n) => (n.lead ? <Box component="span" sx={{ fontWeight: 600 }}>{n.lead.businessName}</Box> : "—"),
  },
  {
    key: "number",
    label: "Number",
    mobile: "title",
    value: (n) => n.number,
    // a real button, so the keyboard opens the row too
    render: (n) => (
      <Link component="button" type="button" underline="hover" color="inherit" sx={{ font: "inherit", fontWeight: 600, whiteSpace: "nowrap" }}>
        {prettyPhone(n.phone) || "Unknown number"}
      </Link>
    ),
  },
  {
    key: "calls",
    label: "Calls",
    value: (n) => n.calls,
    render: (n) => <Chip size="small" label={n.calls} color={n.calls > 1 ? "primary" : "default"} aria-label={plural(n.calls)} />,
  },
  {
    key: "result",
    label: "Last result",
    value: (n) => n.result,
    render: (n) => {
      const r = CALL_RESULTS[n.result] || CALL_RESULTS.connected;
      const Icon = ICONS[n.direction] || PhoneOutgoing;
      return (
        <Box sx={{ display: "flex", alignItems: "center", justifyContent: { xs: "flex-end", sm: "flex-start" }, gap: 1, fontWeight: 600, color: r.color, whiteSpace: "nowrap" }}>
          <Icon size={16} aria-label={n.direction === "outbound" ? "Outgoing" : "Incoming"} />
          {r.label}
        </Box>
      );
    },
  },
  { key: "seconds", label: "Talk time", align: "right", value: (n) => n.seconds, render: (n) => (n.seconds ? callDuration(n.seconds) : "—") },
  { key: "recordings", label: "Recordings", align: "right", value: (n) => n.recordings, render: (n) => n.recordings || "—" },
];

// The calls of a number that isn't a lead, in a panel like a lead's
function NumberPanel({ row, device, onClose }) {
  const { open, close, slide } = useSlideOut(onClose);
  const navigate = useNavigate();
  const may = useMay();
  return (
    <Drawer anchor="right" open={open} onClose={close} slotProps={{ transition: slide, paper: { sx: { width: { xs: "100%", sm: 640, lg: 760 } } } }}>
      <Stack direction="row" spacing={1} sx={{ alignItems: "center", px: 1.5, py: 1, borderBottom: 1, borderColor: "divider" }}>
        <IconButton onClick={close} aria-label="Close">
          <X size={18} />
        </IconButton>
        <Typography variant="h6" component="h2" sx={{ flex: 1 }} noWrap>
          {prettyPhone(row.phone) || "Unknown number"}
        </Typography>
        {row.number.length === 10 && may("leads.create") && (
          <Button
            size="small"
            variant="outlined"
            startIcon={<UserPlus size={15} />}
            onClick={() => navigate("/dashboard/crm/leads", { state: { prefill: { phone: row.number } } })}
          >
            Add as lead
          </Button>
        )}
      </Stack>
      <Box className="rise" sx={{ flex: 1, overflowY: "auto", px: 3, py: 2.5, bgcolor: "background.default" }}>
        {/* callers who hide their number aren't one person: only this phone's */}
        <LeadCalls number={row.number} device={row.number ? undefined : device} />
      </Box>
    </Drawer>
  );
}

// One field phone (/dashboard/crm/devices/:id): its health, and its calls with a line per
// number. A line opens the lead with its call timeline (?number=, so Back closes it).
export default function DeviceDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [device, setDevice] = useState(undefined); // undefined = loading, null = not found
  const [data, setData] = useState(null); // { numbers, total }
  const [limit, setLimit] = useState(PAGE);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [owners, setOwners] = useState([]);
  const [params, setParams] = useSearchParams();

  const load = async () => {
    setLoading(true);
    try {
      setData(await mobileAPI.deviceNumbers(id, { limit }));
      setError("");
    } catch (err) {
      setError(err.message || "Could not load calls");
      setData((cur) => cur || { numbers: [], total: NONE });
    } finally {
      setLoading(false);
    }
  };

  // The phone list is small, so the phone's details come from it.
  const loadDevice = () =>
    mobileAPI
      .devices()
      .then((res) => setDevice((res.devices || []).find((d) => d.id === id) || null))
      .catch((err) => {
        setError(err.message || "Could not load the phone");
        setDevice((cur) => cur || null); // one already on screen stays
      });

  useEffect(() => {
    loadDevice();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);
  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, limit]);
  // who a lead can be given to, in its panel
  useEffect(() => {
    adminAPI
      .listUsers()
      .then((list) => setOwners(list.filter((u) => hasAccess(u, "leads.read"))))
      .catch(() => {});
  }, []);

  useKeepFresh(() => {
    loadDevice();
    load();
  });

  const rows = data?.numbers || [];
  const total = data?.total || NONE;
  const opened = rows.find((n) => n.number === params.get("number"));
  const show = (row) => setParams(row ? { number: row.number } : {});

  const back = (
    <Button
      variant="text"
      color="inherit"
      startIcon={<ArrowLeft size={16} />}
      onClick={() => navigate("/dashboard/crm/devices")}
      sx={{ ml: -1.5, mb: 1.5, color: "text.secondary" }}
    >
      All phones
    </Button>
  );

  if (device === undefined) return <LoadingState text="Loading phone..." />;
  if (device === null) {
    return (
      <Box>
        {back}
        <Typography color="text.secondary">{error || "This phone was not found."}</Typography>
      </Box>
    );
  }

  const status = STATUS[device.status] || STATUS.never;

  return (
    <Box>
      {back}
      <PageHeader
        title={`${device.owner?.username || "Unknown user"}${device.deviceName && device.deviceName !== device.model ? ` · ${device.deviceName}` : ""}`}
        subtitle={[
          ...(device.phoneNumbers || []),
          device.model,
          androidText(device.osVersion),
          device.appVersion && `app ${device.appVersion}`,
        ]
          .filter(Boolean)
          .join(" · ")}
      />

      <Stack direction="row" spacing={1.5} sx={{ alignItems: "center", flexWrap: "wrap", rowGap: 1, mb: 1.5 }}>
        <Chip size="small" label={status.label} color={status.color} variant={device.status === "ok" ? "filled" : "outlined"} />
        {device.issues?.length > 0 && device.status !== "never" && (
          <Typography variant="body2" color="text.secondary">
            {device.issues.join(" · ")}
          </Typography>
        )}
        <Typography variant="body2" color="text.secondary">
          Last check-in: {device.lastHeartbeatAt ? fmtDateTime(device.lastHeartbeatAt) : "never"}
        </Typography>
      </Stack>

      {/* people, not calls: calling one number four times counts once */}
      <SummaryRow>
        <SummaryCard label="Numbers" value={total.numbers} sub={plural(total.calls)} icon={<PhoneCall />} tone="violet" />
        <SummaryCard label="Connected" value={total.reached} sub={plural(total.connected || 0)} icon={<PhoneOutgoing />} tone="green" />
        <SummaryCard label="Talk time" value={callDuration(total.seconds)} icon={<Clock />} tone="blue" />
        <SummaryCard label="Recordings" value={total.recordings} icon={<Mic />} tone="amber" />
      </SummaryRow>

      {error && (
        <Typography color="error" variant="body2" sx={{ mb: 1 }}>
          {error}
        </Typography>
      )}
      <DataTable
        rows={rows}
        columns={COLUMNS}
        getRowId={(n) => n.number}
        loading={loading && !data}
        minWidth={860}
        pageSize={25}
        countLabel="numbers"
        onRowClick={show}
        empty={{
          icon: <PhoneCall />,
          title: "No calls from this phone yet",
          text: "Calls show up once the field app on this phone syncs its call log. If this stays empty, check the phone's status above.",
        }}
      />
      {total.numbers > rows.length && (
        <Box sx={{ textAlign: "center", mt: 2 }}>
          <Button onClick={() => setLimit((n) => n + PAGE)} disabled={loading}>
            {loading ? "Loading…" : "Show older numbers"}
          </Button>
        </Box>
      )}

      {opened?.lead && (
        <LeadPanel
          id={opened.lead.id}
          ids={rows.filter((n) => n.lead).map((n) => n.lead.id)}
          onOpen={(leadId) => show(rows.find((n) => n.lead?.id === leadId))}
          onClose={() => show(null)}
          onChanged={load}
          onDeleted={() => {
            show(null);
            load();
          }}
          owners={owners}
          showCalls
        />
      )}
      {opened && !opened.lead && <NumberPanel row={opened} device={id} onClose={() => show(null)} />}
    </Box>
  );
}
