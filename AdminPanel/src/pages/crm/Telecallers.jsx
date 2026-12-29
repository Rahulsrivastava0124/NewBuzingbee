import { useCallback, useEffect, useState } from "react";
import { Link as RouterLink, useNavigate } from "react-router-dom";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Grid from "@mui/material/Grid";
import IconButton from "@mui/material/IconButton";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import { Eye, Headset, IndianRupee, Pencil, Smartphone, Trophy, UserPlus } from "lucide-react";
import { mobileAPI } from "../../services/api";
import { useFeedback } from "../../components/Feedback";
import { LoadingState, PageHeader, StatCard } from "../../components/common";
import DataTable from "../../components/DataTable";
import { money } from "../finance/format";
import { thisMonth } from "./labels";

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

  if (!rows) return <LoadingState text="Loading telecallers..." />;

  const sum = (k) => rows.reduce((s, t) => s + (t[k] || 0), 0);

  const monthName = (m) => new Date(`${m}-01T00:00:00`).toLocaleDateString("en-IN", { month: "long", year: "numeric" });

  const pay = async (t) => {
    const d = t.payDue;
    const ok = await confirm({
      title: "Pay salary",
      message: `Pay ${money(d.net)} to ${t.username} for ${monthName(d.month)}? Their salary slip is made now.`,
      confirmLabel: "Pay",
    });
    if (!ok) return;
    try {
      await mobileAPI.paySalary(t.id, d.month);
      notify(`${t.username}'s ${monthName(d.month)} salary paid; slip made`, "success");
      await load();
    } catch (err) {
      notify(err.message || "Could not mark as paid", "error");
    }
  };

  // The essentials; everything else is on the telecaller's page
  const columns = [
    {
      key: "username",
      label: "Telecaller",
      mobile: "title",
      value: (t) => t.username,
      render: (t) => (
        <Typography variant="body2" sx={{ fontWeight: 600 }}>
          {t.username}
        </Typography>
      ),
    },
    { key: "callingNumber", label: "Calling number", value: (t) => t.callingNumber || "", render: (t) => t.callingNumber || "—" },
    {
      key: "calls",
      label: "Calls",
      align: "right",
      value: (t) => t.calls,
      render: (t) => (
        <Tooltip title={`${t.connected} connected`}>
          <span>
            {t.calls}
            <Box component="span" sx={{ color: "text.secondary" }}>
              {" "}
              / {t.connected}
            </Box>
          </span>
        </Tooltip>
      ),
    },
    { key: "converted", label: "Converted", align: "right", value: (t) => t.converted.length },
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
          <Stack direction="row" useFlexGap sx={{ alignItems: "center", flexWrap: "wrap", gap: 1 }}>
            <TextField
              type="month"
              size="small"
              label="Month"
              value={month}
              onChange={(e) => e.target.value && setMonth(e.target.value)}
              slotProps={{ inputLabel: { shrink: true } }}
              sx={{ width: 170 }}
            />
            <Button
              variant="outlined"
              startIcon={<Smartphone size={16} />}
              component={RouterLink}
              to="/dashboard/crm/app"
              sx={{ whiteSpace: "nowrap", flexShrink: 0 }}
            >
              Get the app
            </Button>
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
        minWidth={720}
        empty={{
          icon: <Headset />,
          title: "No telecallers yet",
          text: "Add a telecaller to set their salary, leaves, incentive and allotted phone.",
        }}
        actions={(t) => (
          <Stack direction="row" spacing={0.5} sx={{ alignItems: "center", justifyContent: "flex-end" }}>
            {t.payDue && (
              <Button
                size="small"
                variant="contained"
                color="success"
                startIcon={<IndianRupee size={14} />}
                onClick={() => pay(t)}
                sx={{ whiteSpace: "nowrap" }}
              >
                Pay {money(t.payDue.net)}
              </Button>
            )}
            <Tooltip title="View">
              <IconButton size="small" aria-label={`View ${t.username}`} onClick={() => open(t)}>
                <Eye size={16} />
              </IconButton>
            </Tooltip>
            <Tooltip title="Edit">
              <IconButton size="small" aria-label={`Edit ${t.username}`} onClick={() => navigate(`/dashboard/crm/telecallers/${t.id}#details`)}>
                <Pencil size={16} />
              </IconButton>
            </Tooltip>
          </Stack>
        )}
      />
    </Box>
  );
}
