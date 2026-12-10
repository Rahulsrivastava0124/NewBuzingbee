import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Grid from "@mui/material/Grid";
import IconButton from "@mui/material/IconButton";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import { Headset, IndianRupee, Trophy, UserMinus, UserPlus } from "lucide-react";
import { mobileAPI } from "../../services/api";
import { useFeedback } from "../../components/Feedback";
import { LoadingState, PageHeader, StatCard } from "../../components/common";
import DataTable from "../../components/DataTable";
import { money } from "../finance/format";
import { simText, thisMonth } from "./labels";

// Telecallers with the month's pay. Adding or opening one goes to its own page
// (details, salary, leaves, salary slips).


export default function Telecallers() {
  const { notify, confirm } = useFeedback();
  const navigate = useNavigate();
  const [month, setMonth] = useState(thisMonth);
  const [rows, setRows] = useState(null);
  const [loading, setLoading] = useState(false);
  const open = (t) => navigate(`/dashboard/crm/telecallers/${t ? t.id : "new"}`);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await mobileAPI.telecallers({ month });
      setRows(res.telecallers || []);
    } catch (err) {
      notify(err.message || "Could not load telecallers", "error");
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, [month, notify]);

  useEffect(() => {
    load();
  }, [load]);

  const remove = async (t) => {
    const ok = await confirm({
      title: "Remove telecaller",
      message: `${t.username} stays a user (their leaves and salary slips are kept), but stops being a telecaller and calls from any phone are accepted again.`,
      confirmLabel: "Remove",
    });
    if (!ok) return;
    try {
      await mobileAPI.removeTelecaller(t.id);
      notify("Telecaller removed", "success");
      await load();
    } catch (err) {
      notify(err.message || "Could not remove", "error");
    }
  };

  if (!rows) return <LoadingState text="Loading telecallers..." />;

  const sum = (k) => rows.reduce((s, t) => s + (t[k] || 0), 0);

  const columns = [
    {
      key: "username",
      label: "Telecaller",
      mobile: "title",
      value: (t) => t.username,
      render: (t) => (
        <Box>
          <Typography variant="body2" sx={{ fontWeight: 600 }}>
            {t.username}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            {[t.designation, `${t.calls} calls · ${t.connected} connected`].filter(Boolean).join(" · ")}
          </Typography>
        </Box>
      ),
    },
    {
      key: "device",
      label: "Phone & SIM",
      value: (t) => t.device?.name || "",
      render: (t) =>
        t.device ? (
          <Box>
            <Typography variant="body2">{t.device.name}</Typography>
            <Typography variant="caption" color="text.secondary">
              {simText(t.sim)}
              {t.appCallsOnly ? " · app calls only" : ""}
            </Typography>
          </Box>
        ) : (
          <Typography variant="body2" color="text.secondary">
            Any phone{t.appCallsOnly ? " · app calls only" : ""}
          </Typography>
        ),
    },
    { key: "salary", label: "Salary", align: "right", value: (t) => t.salary, render: (t) => money(t.salary) },
    {
      key: "leaveDays",
      label: "Leaves",
      align: "right",
      value: (t) => t.leaveDays,
      render: (t) => (
        <Box>
          <Typography variant="body2">{t.leaveDays}</Typography>
          {t.leaveDeduction > 0 && (
            <Typography variant="caption" color="error.main">
              −{money(t.leaveDeduction)}
            </Typography>
          )}
        </Box>
      ),
    },
    {
      key: "converted",
      label: "Converted",
      align: "right",
      value: (t) => t.converted.length,
      render: (t) => (
        <Box>
          <Typography variant="body2">{t.converted.length}</Typography>
          <Typography variant="caption" color="text.secondary">
            {money(t.wonValue)}
          </Typography>
        </Box>
      ),
    },
    {
      key: "incentive",
      label: "Incentive",
      align: "right",
      value: (t) => t.incentive,
      render: (t) => (
        <Box>
          <Typography variant="body2">{money(t.incentive)}</Typography>
          <Typography variant="caption" color="text.secondary">
            {t.incentivePct}% of won
          </Typography>
        </Box>
      ),
    },
    {
      key: "net",
      label: "Net pay",
      align: "right",
      value: (t) => t.net,
      render: (t) => (
        <Typography variant="body2" sx={{ fontWeight: 700 }}>
          {money(t.net)}
        </Typography>
      ),
    },
  ];

  return (
    <Box>
      <PageHeader
        title="Telecallers"
        actions={
          <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
            <TextField
              type="month"
              size="small"
              label="Month"
              value={month}
              onChange={(e) => e.target.value && setMonth(e.target.value)}
              slotProps={{ inputLabel: { shrink: true } }}
            />
            <Button
              variant="contained"
              startIcon={<UserPlus size={16} />}
              onClick={() => open(null)}
              sx={{ whiteSpace: "nowrap", flexShrink: 0 }}
            >
              Add telecaller
            </Button>
          </Stack>
        }
      />

      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid size={{ xs: 6, md: 3 }}>
          <StatCard label="Telecallers" value={rows.length} icon={<Headset />} />
        </Grid>
        <Grid size={{ xs: 6, md: 3 }}>
          <StatCard
            label="Converted clients"
            value={rows.reduce((s, t) => s + t.converted.length, 0)}
            icon={<Trophy />}
            color="success"
          />
        </Grid>
        <Grid size={{ xs: 6, md: 3 }}>
          <StatCard label="Incentives" value={money(sum("incentive"))} icon={<IndianRupee />} color="warning" />
        </Grid>
        <Grid size={{ xs: 6, md: 3 }}>
          <StatCard label="Total payout" value={money(sum("net"))} icon={<IndianRupee />} color="info" />
        </Grid>
      </Grid>

      <DataTable
        rows={rows}
        columns={columns}
        getRowId={(t) => t.id}
        loading={loading}
        onRowClick={open}
        minWidth={900}
        empty={{
          icon: <Headset />,
          title: "No telecallers yet",
          text: "Add a telecaller to set their salary, leaves, incentive and allotted phone.",
        }}
        actions={(t) => (
          <Tooltip title="Remove as telecaller">
            <IconButton size="small" color="error" aria-label={`Remove ${t.username}`} onClick={() => remove(t)}>
              <UserMinus size={16} />
            </IconButton>
          </Tooltip>
        )}
      />
    </Box>
  );
}
