import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import ButtonBase from "@mui/material/ButtonBase";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { Building2, ChevronRight, Plus } from "lucide-react";
import { companyAPI } from "../../services/api";
import { TrendPanel } from "../../components/charts";
import DataTable from "../../components/DataTable";
import { LoadingState, Panel, SearchField, SummaryCard, SummaryRow } from "../../components/common";
import { fmtDate } from "../finance/format";
import { Page, StateChip } from "./parts";
import { ago, count, daysLeft, figures, planText, rupees, sum, TWO } from "./plan";

const QUIET_DAYS = 7;
const quiet = (d) => !d || Date.now() - new Date(d) > QUIET_DAYS * 86400000;

// Who needs a call today, most urgent first, one row for each: { company, text }
const attention = ({ companies, bills }) => {
  const out = [];
  const add = (rank, company, text) => {
    const row = out.find((x) => x.company === company);
    if (row) row.text += ` ${text}`;
    else out.push({ rank, company, text });
  };
  for (const c of companies) {
    const left = daysLeft(c.endsAt);
    const inTime = left === 0 ? "today" : left === 1 ? "tomorrow" : `in ${left} days`;
    if (c.state === "due") add(0, c, `Plan ended on ${fmtDate(c.endsAt)}. They can work for a week after that.`);
    if (c.state === "ended") add(1, c, `${c.plan === "trial" ? "Free trial" : "Plan"} ended on ${fmtDate(c.endsAt)}. They can look, not add or change.`);
    if (c.state === "trial" && left <= 5) add(2, c, `Free trial ends ${inTime}.`);
    if (c.state === "active" && c.endsAt && left <= 10) add(3, c, `Plan ends ${inTime}.`);
    const oldest = bills.filter((b) => b.company === c.id && !b.paidOn).pop();
    if (oldest) add(4, c, `${rupees(c.unpaid)} not paid since ${fmtDate(oldest.createdAt)}.`);
    if (["active", "trial", "due"].includes(c.state) && quiet(c.usage.lastCallAt) && quiet(c.createdAt)) {
      add(5, c, `No calls for ${QUIET_DAYS} days. Ask them if they need help.`);
    }
  }
  return out.sort((x, y) => x.rank - y.rank);
};

const total = (b) => b.total;

const monthOf = (d) => new Date(d).getFullYear() * 12 + new Date(d).getMonth();
// The last 12 months, with what `get` says of each item added to the month of its date
const byMonth = (items, date, get) => {
  const last = monthOf(new Date());
  return Array.from({ length: 12 }, (_, i) => {
    const m = last - 11 + i;
    const day = new Date(Math.floor(m / 12), m % 12, 1);
    return {
      label: day.toLocaleDateString("en-IN", { month: "short", year: "2-digit" }),
      title: day.toLocaleDateString("en-IN", { month: "long", year: "numeric" }),
      n: sum(items.filter((x) => date(x) && monthOf(date(x)) === m), get),
    };
  });
};
// ₹12,000 as ₹12K, for the scale at the side of the chart
const shortRupees = (n) => (n >= 1000 ? `₹${(n / 1000).toLocaleString("en-IN")}K` : rupees(n));

// Nothing here yet: BuzingBee goes first, so the whole thing is tried on real work
function StartHere({ home, onStart }) {
  const joins = [home.leads && count(home.leads, "lead"), home.telecallers && count(home.telecallers, "telecaller")].filter(Boolean);
  return (
    <Paper sx={{ p: { xs: 3, sm: 6 }, maxWidth: 720 }}>
      <Box component="img" src="/android-chrome-192x192.png" alt="" sx={{ width: 88, mb: 2.5 }} />
      <Typography component="h1" sx={{ fontSize: { xs: 26, sm: 32 }, fontWeight: 600, letterSpacing: "-0.02em", lineHeight: 1.2 }}>
        Start with BuzingBee
      </Typography>
      <Typography color="textSecondary" sx={{ fontSize: 16.5, lineHeight: 1.6, mt: 1.5, maxWidth: "54ch" }}>
        Onboard your own company first, with the form you will use for clients. You see exactly what they will see before anyone else signs in.
      </Typography>
      {joins.length > 0 && (
        <Typography sx={{ fontSize: 16.5, mt: 1.5 }}>
          Your {joins.join(" and ")} join it. Nothing in them changes.
        </Typography>
      )}
      <Button variant="contained" size="large" onClick={onStart} sx={{ mt: 4 }}>
        Onboard BuzingBee
      </Button>
    </Paper>
  );
}

export default function Companies() {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  useEffect(() => {
    companyAPI.list().then(setData, (e) => setError(e.message));
  }, []);

  if (error) return <Alert severity="error">{error}</Alert>;
  if (!data) return <LoadingState text="Loading clients..." />;
  const start = () => navigate("/dashboard/companies/new");
  if (!data.ready) return <StartHere home={data.home} onStart={start} />;

  const open = (c) => navigate(`/dashboard/companies/${c.id}`);
  const todo = attention(data);
  const q = search.trim().toLowerCase();
  const rows = data.companies.filter((c) => [c.name, c.contact.name, c.contact.phone, c.contact.email].join(" ").toLowerCase().includes(q));

  const columns = [
    {
      key: "name",
      label: "Client",
      mobile: "title",
      value: (c) => c.name,
      render: (c) => (
        <Box>
          <Typography noWrap title={c.name} sx={{ fontWeight: 600, fontSize: 15, maxWidth: 260 }}>{c.name}</Typography>
          <Typography color="textSecondary" sx={{ fontSize: 13.5, fontWeight: 400 }}>
            {c.contact.name}
          </Typography>
        </Box>
      ),
    },
    {
      key: "state",
      label: "Plan",
      value: (c) => c.state,
      render: (c) => (
        <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
          <StateChip state={c.state} />
          <Typography color="textSecondary" sx={{ fontSize: 14, whiteSpace: "nowrap" }}>
            {c.endsAt ? `${["due", "ended"].includes(c.state) ? "ended" : "until"} ${fmtDate(c.endsAt)}` : planText(c)}
          </Typography>
        </Stack>
      ),
    },
    {
      key: "telecallers",
      label: "Telecallers",
      align: "right",
      value: (c) => c.usage.telecallers,
      render: (c) => (c.limits.telecallers == null ? c.usage.telecallers : `${c.usage.telecallers} of ${c.limits.telecallers}`),
    },
    { key: "calls30", label: "Calls, 30 days", align: "right", value: (c) => c.usage.calls30 },
    { key: "leads30", label: "New leads, 30 days", align: "right", value: (c) => c.usage.leads30 },
    { key: "leads", label: "All leads", align: "right", value: (c) => c.usage.leads },
    { key: "last", label: "Last call", align: "right", value: (c) => c.usage.lastCallAt || "", render: (c) => ago(c.usage.lastCallAt) },
    { key: "unpaid", label: "Not paid", align: "right", value: (c) => c.unpaid, render: (c) => (c.unpaid ? <b>{rupees(c.unpaid)}</b> : "—") },
  ];

  return (
    <Page
      action={
        <Button variant="contained" startIcon={<Plus />} onClick={start}>
          Onboard client
        </Button>
      }
    >
      <Stack spacing={1.5}>
        {/* The list first, the numbers and charts after it */}
        <DataTable
          rows={rows}
          columns={columns}
          getRowId={(c) => c.id}
          onRowClick={open}
          countLabel="clients"
          minWidth={1040}
          toolbar={
            <Stack direction="row" sx={{ justifyContent: "space-between", alignItems: "center", gap: 1.5, flexWrap: "wrap" }}>
              <Typography variant="h6" component="h2">
                All clients
              </Typography>
              {data.companies.length > 5 && <SearchField value={search} onChange={setSearch} placeholder="Search by client, owner or number" />}
            </Stack>
          }
          empty={{ icon: <Building2 />, title: "No client found", text: "Try another name or number." }}
        />
        {todo.length > 0 && (
          <Panel title="Needs your attention" sx={{ pb: "8px !important" }}>
            {todo.map(({ company, text }) => (
              <ButtonBase
                key={company.id}
                onClick={() => open(company)}
                sx={{
                  width: "100%",
                  textAlign: "left",
                  justifyContent: "space-between",
                  gap: 2,
                  py: 1.5,
                  borderTop: 1,
                  borderColor: "divider",
                  "&:hover": { bgcolor: "action.hover" },
                  "&.Mui-focusVisible": { outline: "2px solid", outlineColor: "primary.dark" },
                }}
              >
                <Box sx={{ minWidth: 0 }}>
                  <Typography sx={{ fontWeight: 600 }}>{company.name}</Typography>
                  <Typography color="textSecondary" sx={{ fontSize: 14.5 }}>
                    {text}
                  </Typography>
                </Box>
                <ChevronRight size={18} />
              </ButtonBase>
            ))}
          </Panel>
        )}
        <SummaryRow sx={{ mb: 0 }}>
          {figures(data).map((card) => (
            <SummaryCard key={card.label} {...card} icon={<card.Icon />} />
          ))}
        </SummaryRow>
        <Box sx={TWO}>
          <TrendPanel
            title="Money received each month"
            first="Month"
            data={byMonth(data.bills, (b) => b.paidOn, total)}
            series={[{ key: "n", name: "Received, with GST" }]}
            format={rupees}
            axis={shortRupees}
            empty="No payment yet. Mark a bill as paid and it shows here."
          />
          <TrendPanel
            title="Clients onboarded each month"
            first="Month"
            data={byMonth(data.companies.filter((c) => !c.home), (c) => c.createdAt, () => 1)}
            series={[{ key: "n", name: "Onboarded" }]}
            empty="No client yet. Onboard one and it shows here."
          />
        </Box>
      </Stack>
    </Page>
  );
}
