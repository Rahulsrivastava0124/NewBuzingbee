import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import IconButton from "@mui/material/IconButton";
import Link from "@mui/material/Link";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import { AlertTriangle, CheckCircle2, CircleOff, MapPin, Smartphone, Trash2, WifiOff } from "lucide-react";
import { mobileAPI } from "../../services/api";
import { useKeepFresh } from "../../services/useKeepFresh";
import { useFeedback } from "../../components/Feedback";
import useMay from "../../utils/useMay";
import { LoadingState, SummaryCard, SummaryRow } from "../../components/common";
import DataTable from "../../components/DataTable";
import { androidText, fmtDateTime, prettyPhone } from "./labels";

// Field phones running the capture app, with the health each one last reported.
// The server works out the status; this page just shows it and lets a manager
// revoke a phone (its capture stops at the next sync), restore it or delete it.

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
  const may = useMay();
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
  // phones report through the day; a failed try leaves the list as it is
  useKeepFresh(() => mobileAPI.devices().then((res) => setDevices(res.devices || []), () => {}), 60000);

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

  const remove = async (d) => {
    const ok = await confirm({
      title: "Delete this phone",
      message: `Delete ${d.owner?.username || "this user"}'s ${d.deviceName || d.model || "phone"}? Its calls and recordings stay on their leads, but the phone and its own call page are gone for good. ${
        d.revokedAt
          ? "Deleting also lifts the revoke: if someone signs in to the app on it again, it can capture calls."
          : "If the app is still signed in on it, it comes back here the next time the app is opened."
      }`,
      confirmLabel: "Delete",
    });
    if (!ok) return;
    try {
      await mobileAPI.deleteDevice(d.id);
      notify("Phone deleted", "success");
      await load();
    } catch (err) {
      notify(err.message || "Could not delete the phone", "error");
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
        <Typography variant="body2" noWrap sx={{ fontWeight: 600 }}>
          {d.owner?.username || "Unknown"}
        </Typography>
      ),
    },
    {
      key: "numbers",
      label: "Number",
      value: (d) => (d.phoneNumbers || []).join(", "),
      render: (d) => (
        <Box component="span" sx={{ fontVariantNumeric: "tabular-nums" }}>
          {(d.phoneNumbers || []).map(prettyPhone).join(", ") || "—"}
        </Box>
      ),
    },
    {
      key: "device",
      label: "Device",
      value: (d) => d.deviceName || d.model || "",
      render: (d) => (
        <Tooltip
          title={[d.model, androidText(d.osVersion), d.appVersion && `app ${d.appVersion}`]
            .filter(Boolean)
            .join(" · ")}
        >
          <span>{d.deviceName || d.model || "—"}</span>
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
        const chip = <Chip size="small" label={s.label} color={s.color} />;
        if (!issues.length) return chip;
        // What is wrong, in the row; how to fix it is on hover and on the phone's page
        return (
          <Tooltip title={issues.map((i) => <Box key={i}>{i}</Box>)}>
            <Box>
              {chip}
              {issues.map((i) => (
                <Typography key={i} variant="caption" color="text.secondary" sx={{ display: "block", lineHeight: 1.4, "&:first-of-type": { mt: 0.5 } }}>
                  {i.split(". ")[0]}
                </Typography>
              ))}
            </Box>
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
      key: "recordings",
      label: "Recordings",
      align: "right",
      value: (d) => d.health?.uploaded ?? -1,
      render: (d) =>
        d.health ? (
          <Tooltip title={`${d.health.pending} pending · ${d.health.quarantined} failed`}>
            <span>{d.health.uploaded}</span>
          </Tooltip>
        ) : (
          "—"
        ),
    },
    {
      key: "lastRecording",
      label: "Last recording",
      value: (d) => (d.health?.lastRecordingAt ? new Date(d.health.lastRecordingAt).getTime() : 0),
      render: (d) => (d.health ? ago(d.health.lastRecordingAt) : "—"),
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
      <SummaryRow>
        <SummaryCard label="OK" value={tally("ok")} icon={<CheckCircle2 />} tone="green" />
        <SummaryCard label="Needs attention" value={tally("attention")} icon={<AlertTriangle />} tone="amber" />
        <SummaryCard label="Offline" value={tally("offline")} icon={<WifiOff />} tone="red" />
        <SummaryCard label="Not reporting" value={tally("never")} icon={<Smartphone />} tone="blue" />
      </SummaryRow>

      <DataTable
        rows={rows}
        columns={columns}
        getRowId={(d) => d.id}
        loading={loading}
        onRowClick={open}
        minWidth={1100}
        empty={{
          icon: <Smartphone />,
          title: "No phones yet",
          text: "A phone appears here once someone signs in to the field app on it.",
        }}
        actions={(d) => (
          <>
            {may("devices.update") && (d.revokedAt ? (
              <Button size="small" onClick={() => setRevoked(d, false)}>
                Restore
              </Button>
            ) : (
              <Tooltip title="Revoke: stop call capture on this phone">
                <IconButton size="small" aria-label="Revoke" onClick={() => setRevoked(d, true)}>
                  <CircleOff size={16} />
                </IconButton>
              </Tooltip>
            ))}
            {may("devices.delete") && (
              <Tooltip title="Delete this phone">
                <IconButton size="small" color="error" aria-label="Delete" onClick={() => remove(d)}>
                  <Trash2 size={16} />
                </IconButton>
              </Tooltip>
            )}
          </>
        )}
      />
    </Box>
  );
}
