import { useEffect, useState } from "react";
import { Link as RouterLink, useNavigate, useParams } from "react-router-dom";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Grid from "@mui/material/Grid";
import Link from "@mui/material/Link";
import Stack from "@mui/material/Stack";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import { ArrowLeft, Clock, Mic, MicOff, PhoneCall, PhoneIncoming, PhoneMissed, PhoneOutgoing, Play, RefreshCw } from "lucide-react";
import { mobileAPI } from "../../services/api";
import { LoadingState, PageHeader, StatCard } from "../../components/common";
import DataTable from "../../components/DataTable";
import { CALL_RESULTS, callDuration, fmtDateTime } from "./labels";

const ICONS = { outbound: PhoneOutgoing, inbound: PhoneIncoming, missed: PhoneMissed };
const PAGE = 100;
const STATUS = {
  ok: { label: "OK", color: "success" },
  attention: { label: "Needs attention", color: "warning" },
  offline: { label: "Offline", color: "error" },
  never: { label: "Not reporting", color: "default" },
  revoked: { label: "Revoked", color: "default" },
};

// One field phone (/dashboard/crm/devices/:id): its health, and its call history
// as a table with each call's recording (stored in the cloud) playable in place.
export default function DeviceDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [device, setDevice] = useState(undefined); // undefined = loading, null = not found
  const [calls, setCalls] = useState(null);
  const [cursor, setCursor] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [audio, setAudio] = useState({}); // callId -> signed url | "loading" | "error"

  const load = async (after) => {
    setLoading(true);
    setError("");
    try {
      const res = await mobileAPI.calls({ device: id, limit: PAGE, cursor: after || undefined });
      setCalls((prev) => [...(after ? prev || [] : []), ...(res.calls || [])]);
      setCursor(res.nextCursor || null);
    } catch (err) {
      setError(err.message || "Could not load calls");
      setCalls((prev) => prev || []);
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
        setDevice(null);
      });

  const refresh = () => {
    loadDevice();
    load();
  };

  useEffect(() => {
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const play = async (call) => {
    setAudio((a) => ({ ...a, [call.id]: "loading" }));
    try {
      const res = await mobileAPI.recordingUrl(call.recording.id);
      setAudio((a) => ({ ...a, [call.id]: res.url }));
    } catch {
      setAudio((a) => ({ ...a, [call.id]: "error" }));
    }
  };

  const list = calls || [];
  const recorded = list.filter((c) => c.recording).length;
  const connected = list.filter((c) => (c.result || "connected") === "connected").length;
  const talkSec = list.reduce((sum, c) => sum + ((c.result || "connected") === "connected" ? c.durationSec || 0 : 0), 0);

  const columns = [
    {
      key: "startedAt",
      label: "Date & time",
      value: (c) => new Date(c.startedAt).getTime(),
      mobile: "subtitle",
      render: (c) => fmtDateTime(c.startedAt),
    },
    {
      key: "who",
      label: "Number / lead",
      mobile: "title",
      value: (c) => c.lead?.businessName || c.phone,
      render: (c) => (
        <Box>
          {c.lead ? (
            <Link component={RouterLink} to={`/dashboard/crm/leads/${c.lead.id}`} underline="hover" sx={{ fontWeight: 600 }}>
              {c.lead.businessName}
            </Link>
          ) : (
            <Typography variant="body2" sx={{ fontWeight: 600 }}>
              {c.phone || "Unknown number"}
            </Typography>
          )}
          {c.lead && (
            <Typography variant="caption" color="text.secondary" sx={{ display: "block" }}>
              {c.phone}
            </Typography>
          )}
        </Box>
      ),
    },
    {
      key: "result",
      label: "Call",
      value: (c) => c.result || "connected",
      render: (c) => {
        const r = CALL_RESULTS[c.result] || CALL_RESULTS.connected;
        const Icon = ICONS[c.direction] || PhoneOutgoing;
        return (
          <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
            <Icon size={16} color={r.color} />
            <Box>
              <Typography variant="body2" sx={{ fontWeight: 600, color: r.color }}>
                {r.label}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {c.direction === "outbound" ? "Outgoing" : "Incoming"}
              </Typography>
            </Box>
          </Stack>
        );
      },
    },
    {
      key: "durationSec",
      label: "Duration",
      align: "right",
      value: (c) => c.durationSec || 0,
      render: (c) => (c.durationSec ? callDuration(c.durationSec) : "—"),
    },
    {
      key: "recording",
      label: "Recording",
      width: 300,
      value: (c) => (c.recording ? 1 : 0),
      render: (c) => {
        if (!c.recording) {
          return (
            <Tooltip title={c.durationSec ? "No recording found on the phone for this call" : "Not answered: nothing to record"}>
              <Stack direction="row" spacing={0.75} sx={{ alignItems: "center", color: "text.disabled" }}>
                <MicOff size={16} />
                <Typography variant="body2">None</Typography>
              </Stack>
            </Tooltip>
          );
        }
        const src = audio[c.id];
        if (src?.startsWith?.("http")) {
          return <Box component="audio" controls autoPlay src={src} sx={{ width: 260, height: 36, display: "block" }} />;
        }
        return (
          <Button
            size="small"
            variant="outlined"
            startIcon={<Play size={14} />}
            disabled={src === "loading"}
            onClick={() => play(c)}
          >
            {src === "loading" ? "Loading…" : src === "error" ? "Retry" : "Play"}
          </Button>
        );
      },
    },
  ];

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
          device.osVersion && `Android ${device.osVersion}`,
          device.appVersion && `app ${device.appVersion}`,
        ]
          .filter(Boolean)
          .join(" · ")}
        actions={
          <Button variant="outlined" startIcon={<RefreshCw size={16} />} onClick={refresh} disabled={loading}>
            Refresh
          </Button>
        }
      />

      <Stack direction="row" spacing={1.5} sx={{ alignItems: "center", flexWrap: "wrap", rowGap: 1, mb: 3 }}>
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

      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid size={{ xs: 6, md: 3 }}>
          <StatCard label={cursor ? "Calls loaded" : "Calls"} value={list.length} icon={<PhoneCall />} color="primary" />
        </Grid>
        <Grid size={{ xs: 6, md: 3 }}>
          <StatCard label="Connected" value={connected} icon={<PhoneOutgoing />} color="success" />
        </Grid>
        <Grid size={{ xs: 6, md: 3 }}>
          <StatCard label="Talk time" value={callDuration(talkSec)} icon={<Clock />} color="info" />
        </Grid>
        <Grid size={{ xs: 6, md: 3 }}>
          <StatCard label="Recordings" value={recorded} icon={<Mic />} color="warning" />
        </Grid>
      </Grid>

      {error && (
        <Typography color="error" variant="body2" sx={{ mb: 1 }}>
          {error}
        </Typography>
      )}
      <DataTable
        rows={list}
        columns={columns}
        getRowId={(c) => c.id}
        loading={loading && !calls}
        minWidth={880}
        pageSize={25}
        countLabel="calls"
        empty={{
          icon: <PhoneCall />,
          title: "No calls from this phone yet",
          text: "Calls show up once the field app on this phone syncs its call log. If this stays empty, check the phone's status above.",
        }}
      />
      {cursor && (
        <Box sx={{ textAlign: "center", mt: 2 }}>
          <Button onClick={() => load(cursor)} disabled={loading}>
            {loading ? "Loading…" : "Load older calls"}
          </Button>
        </Box>
      )}
    </Box>
  );
}
