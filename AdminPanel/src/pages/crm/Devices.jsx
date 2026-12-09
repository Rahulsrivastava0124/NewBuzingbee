import { useCallback, useEffect, useState } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Grid from "@mui/material/Grid";
import Link from "@mui/material/Link";
import Stack from "@mui/material/Stack";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import { AlertTriangle, CheckCircle2, CircleOff, MapPin, RefreshCw, Smartphone, WifiOff } from "lucide-react";
import { mobileAPI } from "../../services/api";
import { useFeedback } from "../../components/Feedback";
import { LoadingState, PageHeader, StatCard } from "../../components/common";
import DataTable from "../../components/DataTable";
import { fmtDateTime } from "./labels";

// Field phones running the capture app, with the health each one last reported.
// The server works out the status; this page just shows it and lets a manager
// revoke a phone (its capture stops at the next sync) or restore it.

const STATUS = {
  ok: { label: "OK", color: "success" },
  attention: { label: "Needs attention", color: "warning" },
  offline: { label: "Offline", color: "error" },
  never: { label: "Not reporting", color: "default" },
  revoked: { label: "Revoked", color: "default" },
};
// Worst first, so problems sit at the top of the table
const RANK = { offline: 0, attention: 1, never: 2, ok: 3, revoked: 4 };

const ago = (date) => {
  if (!date) return "Never";
  const mins = Math.round((Date.now() - new Date(date)) / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours} h ago`;
  return fmtDateTime(date);
};

export default function Devices() {
  const { notify, confirm } = useFeedback();
  const [devices, setDevices] = useState(null);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await mobileAPI.devices();
      setDevices(res.devices || []);
    } catch (err) {
      notify(err.message || "Could not load devices", "error");
      setDevices([]);
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    load();
  }, [load]);

  const setRevoked = async (d, revoke) => {
    if (revoke) {
      const ok = await confirm({
        title: "Revoke this phone",
        message: `Stop call capture on ${d.owner?.username || "this user"}'s ${d.model || "phone"}? It stops at its next sync. You can restore it later.`,
        confirmLabel: "Revoke",
      });
      if (!ok) return;
    }
    try {
      await (revoke ? mobileAPI.revokeDevice(d.id) : mobileAPI.restoreDevice(d.id));
      notify(revoke ? "Phone revoked" : "Phone restored", "success");
      await load();
    } catch (err) {
      notify(err.message || "Could not update the phone", "error");
    }
  };

  if (!devices) return <LoadingState text="Loading phones..." />;

  const tally = (s) => devices.filter((d) => d.status === s).length;
  const rows = [...devices].sort((a, b) => RANK[a.status] - RANK[b.status]);

  const columns = [
    {
      key: "owner",
      label: "User",
      mobile: "title",
      value: (d) => d.owner?.username || "",
      render: (d) => (
        <Box>
          <Typography variant="body2" sx={{ fontWeight: 600 }}>
            {d.owner?.username || "Unknown"}
          </Typography>
          {d.deviceName && d.deviceName !== d.model && (
            <Typography variant="body2" color="text.secondary">
              {d.deviceName}
            </Typography>
          )}
          <Typography variant="caption" color="text.secondary">
            {[d.model, d.osVersion && `Android ${d.osVersion}`, d.appVersion && `app ${d.appVersion}`]
              .filter(Boolean)
              .join(" · ") || "No device details"}
          </Typography>
        </Box>
      ),
    },
    {
      key: "status",
      label: "Status",
      value: (d) => RANK[d.status],
      render: (d) => {
        const s = STATUS[d.status] || STATUS.never;
        return (
          <Stack spacing={0.5} sx={{ alignItems: "flex-start" }}>
            <Chip size="small" label={s.label} color={s.color} variant={d.status === "ok" ? "filled" : "outlined"} />
            {d.issues?.length > 0 && d.status !== "never" && (
              <Typography variant="caption" color="text.secondary" sx={{ lineHeight: 1.4 }}>
                {d.issues.join(" · ")}
              </Typography>
            )}
          </Stack>
        );
      },
    },
    {
      key: "lastHeartbeatAt",
      label: "Last check-in",
      value: (d) => (d.lastHeartbeatAt ? new Date(d.lastHeartbeatAt).getTime() : 0),
      render: (d) => (
        <Tooltip title={d.lastHeartbeatAt ? fmtDateTime(d.lastHeartbeatAt) : "No heartbeat yet"}>
          <span>{ago(d.lastHeartbeatAt)}</span>
        </Tooltip>
      ),
    },
    {
      key: "lastLoginAt",
      label: "Last sign-in",
      value: (d) => (d.lastLoginAt ? new Date(d.lastLoginAt).getTime() : 0),
      render: (d) => (
        <Tooltip title={d.lastLoginAt ? fmtDateTime(d.lastLoginAt) : "No sign-in recorded since this was added"}>
          <span>{ago(d.lastLoginAt)}</span>
        </Tooltip>
      ),
    },
    {
      key: "location",
      label: "Location",
      value: (d) => (d.location?.at ? new Date(d.location.at).getTime() : 0),
      render: (d) => {
        const l = d.location;
        if (!l) {
          return (
            <Typography variant="body2" color="text.secondary">
              Not shared
            </Typography>
          );
        }
        const coords = `${l.lat.toFixed(5)}, ${l.lng.toFixed(5)}`;
        return (
          <Stack spacing={0.25} sx={{ alignItems: "flex-start" }}>
            <Link
              href={`https://www.google.com/maps?q=${l.lat},${l.lng}`}
              target="_blank"
              rel="noopener noreferrer"
              underline="hover"
              sx={{ display: "inline-flex", alignItems: "center", gap: 0.5, fontWeight: 600 }}
            >
              <MapPin size={14} />
              {l.place || coords}
            </Link>
            <Tooltip title={`${fmtDateTime(l.at)} · ${coords}`}>
              <Typography variant="caption" color="text.secondary">
                {ago(l.at)}
                {l.accuracyM != null ? `, within ${l.accuracyM} m` : ""}
              </Typography>
            </Tooltip>
          </Stack>
        );
      },
    },
    {
      key: "lastRecording",
      label: "Last recording",
      value: (d) => (d.health?.lastRecordingAt ? new Date(d.health.lastRecordingAt).getTime() : 0),
      render: (d) => ago(d.health?.lastRecordingAt),
    },
    {
      key: "uploads",
      label: "Uploads",
      align: "right",
      value: (d) => d.health?.uploaded || 0,
      render: (d) =>
        d.health ? (
          <Tooltip title={`${d.health.pending} pending · ${d.health.quarantined} failed`}>
            <span>{d.health.uploaded}</span>
          </Tooltip>
        ) : (
          "—"
        ),
    },
  ];

  return (
    <Box>
      <PageHeader
        title="Field phones"
        subtitle="Phones running the BuzingBee field app: who uses each one, where it last checked in, and whether it is still syncing and recording calls."
        actions={
          <Button variant="outlined" startIcon={<RefreshCw size={16} />} onClick={load} disabled={loading}>
            Refresh
          </Button>
        }
      />

      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid size={{ xs: 6, md: 3 }}>
          <StatCard label="OK" value={tally("ok")} icon={<CheckCircle2 />} color="success" />
        </Grid>
        <Grid size={{ xs: 6, md: 3 }}>
          <StatCard label="Needs attention" value={tally("attention")} icon={<AlertTriangle />} color="warning" />
        </Grid>
        <Grid size={{ xs: 6, md: 3 }}>
          <StatCard label="Offline" value={tally("offline")} icon={<WifiOff />} color="error" />
        </Grid>
        <Grid size={{ xs: 6, md: 3 }}>
          <StatCard label="Not reporting" value={tally("never")} icon={<Smartphone />} color="info" />
        </Grid>
      </Grid>

      <DataTable
        rows={rows}
        columns={columns}
        getRowId={(d) => d.id}
        loading={loading}
        minWidth={1180}
        empty={{
          icon: <Smartphone />,
          title: "No phones yet",
          text: "A phone appears here once someone signs in to the field app on it.",
        }}
        actions={(d) =>
          d.revokedAt ? (
            <Button size="small" onClick={() => setRevoked(d, false)}>
              Restore
            </Button>
          ) : (
            <Button size="small" color="error" startIcon={<CircleOff size={14} />} onClick={() => setRevoked(d, true)}>
              Revoke
            </Button>
          )
        }
      />
    </Box>
  );
}
