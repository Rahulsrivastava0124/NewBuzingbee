import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Grid from "@mui/material/Grid";
import IconButton from "@mui/material/IconButton";
import Link from "@mui/material/Link";
import Stack from "@mui/material/Stack";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import { AlertTriangle, CheckCircle2, CircleOff, MapPin, RefreshCw, Smartphone, WifiOff } from "lucide-react";
import { mobileAPI } from "../../services/api";
import { useFeedback } from "../../components/Feedback";
import { LoadingState, StatCard } from "../../components/common";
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
  const navigate = useNavigate();
  const open = (d) => navigate(`/dashboard/crm/devices/${d.id}`);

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

  // Short form of an issue for the table ("Call recording off"); the full text is in the tooltip
  const short = (issue) => issue.replace(/\s*\(.*\)\s*$/, "");

  const columns = [
    {
      key: "owner",
      label: "Phone",
      mobile: "title",
      value: (d) => `${d.owner?.username || ""} ${(d.phoneNumbers || []).join(" ")} ${d.deviceName || d.model || ""}`,
      render: (d) => (
        <Tooltip
          title={[d.model, d.osVersion && `Android ${d.osVersion}`, d.appVersion && `app ${d.appVersion}`]
            .filter(Boolean)
            .join(" · ")}
        >
          <Box>
            <Typography variant="body2" sx={{ fontWeight: 600 }}>
              {d.owner?.username || "Unknown"}
            </Typography>
            <Typography variant="caption" color="text.secondary" sx={{ fontVariantNumeric: "tabular-nums" }}>
              {[d.phoneNumbers?.join(", "), d.deviceName || d.model].filter(Boolean).join(" · ") || "No device details"}
            </Typography>
          </Box>
        </Tooltip>
      ),
    },
    {
      key: "status",
      label: "Status",
      value: (d) => RANK[d.status],
      render: (d) => {
        const s = STATUS[d.status] || STATUS.never;
        const issues = d.status === "never" ? [] : d.issues || [];
        return (
          <Tooltip title={issues.join(" · ")}>
            <Stack spacing={0.5} sx={{ alignItems: "flex-start" }}>
              <Chip size="small" label={s.label} color={s.color} variant={d.status === "ok" ? "filled" : "outlined"} />
              {issues.length > 0 && (
                <Typography variant="caption" color="text.secondary" noWrap sx={{ maxWidth: 260 }}>
                  {short(issues[0])}
                  {issues.length > 1 ? ` +${issues.length - 1} more` : ""}
                </Typography>
              )}
            </Stack>
          </Tooltip>
        );
      },
    },
    {
      key: "lastHeartbeatAt",
      label: "Last active",
      value: (d) => (d.lastHeartbeatAt ? new Date(d.lastHeartbeatAt).getTime() : 0),
      render: (d) => (
        <Tooltip
          title={`Check-in: ${d.lastHeartbeatAt ? fmtDateTime(d.lastHeartbeatAt) : "never"} · Sign-in: ${
            d.lastLoginAt ? fmtDateTime(d.lastLoginAt) : "not recorded"
          }`}
        >
          <span>{ago(d.lastHeartbeatAt)}</span>
        </Tooltip>
      ),
    },
    {
      key: "lastRecording",
      label: "Recordings",
      value: (d) => (d.health?.lastRecordingAt ? new Date(d.health.lastRecordingAt).getTime() : 0),
      render: (d) =>
        d.health ? (
          <Tooltip title={`${d.health.pending} pending · ${d.health.quarantined} failed`}>
            <Box>
              <Typography variant="body2">{d.health.uploaded} uploaded</Typography>
              <Typography variant="caption" color="text.secondary">
                last {ago(d.health.lastRecordingAt).toLowerCase()}
              </Typography>
            </Box>
          </Tooltip>
        ) : (
          "—"
        ),
    },
    {
      key: "location",
      label: "Location",
      value: (d) => (d.location?.at ? new Date(d.location.at).getTime() : 0),
      render: (d) => {
        const l = d.location;
        if (!l)
          return (
            <Typography variant="body2" color="text.secondary">
              —
            </Typography>
          );
        const coords = `${l.lat.toFixed(5)}, ${l.lng.toFixed(5)}`;
        return (
          <Tooltip title={`${fmtDateTime(l.at)} · ${coords}${l.accuracyM != null ? ` · within ${l.accuracyM} m` : ""}`}>
            <Link
              href={`https://www.google.com/maps?q=${l.lat},${l.lng}`}
              target="_blank"
              rel="noopener noreferrer"
              underline="hover"
              onClick={(e) => e.stopPropagation()}
              sx={{ display: "inline-flex", alignItems: "center", gap: 0.5 }}
            >
              <MapPin size={14} />
              {l.place || coords}
            </Link>
          </Tooltip>
        );
      },
    },
  ];

  return (
    <Box>
      <Stack direction="row" sx={{ justifyContent: "flex-end", mb: 2 }}>
        <Button variant="outlined" startIcon={<RefreshCw size={16} />} onClick={load} disabled={loading}>
          Refresh
        </Button>
      </Stack>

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
        onRowClick={open}
        minWidth={900}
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
            <Tooltip title="Revoke: stop call capture on this phone">
              <IconButton size="small" color="error" aria-label="Revoke" onClick={() => setRevoked(d, true)}>
                <CircleOff size={16} />
              </IconButton>
            </Tooltip>
          )
        }
      />
    </Box>
  );
}
