import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { CalendarClock, ChevronRight, PhoneCall, PhoneOutgoing, Trophy, UsersRound } from "lucide-react";
import { crmAPI } from "../services/api";
import DataTable from "../components/DataTable";
import { LoadingState, PageHeader, SummaryCard, SummaryRow } from "../components/common";
import { BarPanel, Change, Funnel, RangeToggle, TrendPanel } from "../components/charts";
import { Panel } from "../components/parts";
import { byTime, eachText } from "../utils/format";
import { count, rupees } from "../utils/plan";

const pct = (part, whole) => (whole ? Math.round((part / whole) * 100) : 0);
const hourText = (h) => `${h % 12 || 12} ${h < 12 ? "am" : "pm"}`;
const talkTime = (sec) => (sec < 3600 ? `${Math.round(sec / 60)} min` : `${Math.floor(sec / 3600)} h ${Math.round((sec % 3600) / 60)} min`);
const FEW = 5; // calls in an hour that say nothing about the hour yet

// When people pick up: the share of calls answered in each hour of the day
function BestTime({ hours }) {
  // Hours that hold a fair part of the calls: three lucky ones at 10 pm are not the best time
  const total = hours.reduce((s, h) => s + h.calls, 0);
  const known = hours.filter((h) => h.calls >= Math.max(10, total / 20));
  const best = known.length > 1 && known.reduce((a, b) => (b.answered / b.calls > a.answered / a.calls ? b : a));
  // the working day, and any other such hour
  const from = Math.min(9, ...known.map((h) => h.hour));
  const to = Math.max(19, ...known.map((h) => h.hour));
  const data = Array.from({ length: to - from + 1 }, (_, i) => {
    const h = hours.find((x) => x.hour === from + i) || { calls: 0, answered: 0 };
    return {
      label: hourText(from + i),
      title: `${hourText(from + i)} to ${hourText(from + i + 1)}`,
      calls: h.calls,
      share: h.calls >= FEW ? pct(h.answered, h.calls) : null, // too few to say
    };
  });
  return (
    <TrendPanel
      title="Best time to call"
      hint={[best?.answered && `Between ${hourText(best.hour)} and ${hourText(best.hour + 1)}, ${pct(best.answered, best.calls)}% of calls are answered.`, data.some((d) => d.calls && d.share === null) && `Hours with fewer than ${FEW} calls are left out.`].filter(Boolean).join(" ")}
      data={data}
      series={[
        { key: "share", name: "Answered" },
        { key: "calls", name: "Calls made", tipOnly: true, format: (n) => n.toLocaleString("en-IN") },
      ]}
      first="Time"
      top={100}
      format={(n) => `${n}%`}
      empty="No answered calls yet in this time."
    />
  );
}

export default function Analytics() {
  const navigate = useNavigate();
  const [days, setDays] = useState(30);
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let live = true;
    crmAPI
      .analytics(days)
      .then((r) => live && (setData(r), setError("")))
      .catch((e) => live && setError(e.message));
    return () => {
      live = false;
    };
  }, [days]);

  if (error && !data) return <Alert severity="error">{error}</Alert>;
  if (!data) return <LoadingState text="Loading analytics..." />;

  const { now, before, everyone } = data;
  const loading = data.days !== days; // the last numbers stay, faded, until the new ones come
  const each = eachText(data.days);
  const time = byTime(data.daily, ["leads", "calls", "answered"]);
  const answered = { now: pct(now.answered, now.calls), before: pct(before.answered, before.calls) };

  return (
    <Box>
      <PageHeader
        subtitle={`${everyone ? "Compared" : "Your own leads and calls, compared"} with the ${data.days === 84 ? "12 weeks" : `${data.days} days`} before.`}
        actions={
          <>
            {data.late > 0 && (
              <Button
                onClick={() => navigate("/dashboard/crm/leads?view=today")}
                endIcon={<ChevronRight size={17} />}
                sx={{ minHeight: 44, px: 1.75, gap: 1, bgcolor: "#fff1f2", color: "#b91c1c", "&:hover": { bgcolor: "#ffe4e6" }, "& .MuiButton-endIcon": { ml: 0 } }}
              >
                <CalendarClock size={19} />
                {count(data.late, "late follow-up")}
              </Button>
            )}
            <RangeToggle value={days} onChange={setDays} />
          </>
        }
      />
      <Stack spacing={1.5} aria-busy={loading} sx={{ opacity: loading ? 0.5 : 1, transition: "opacity .15s" }}>
        {error && <Alert severity="error">{error}</Alert>}
        <SummaryRow sx={{ mb: 0 }}>
          <SummaryCard tone="amber" icon={<UsersRound />} label="New leads" value={now.leads.toLocaleString("en-IN")} sub={<Change now={now.leads} before={before.leads} />} />
          <SummaryCard tone="violet" icon={<PhoneCall />} label="Calls made" value={now.calls.toLocaleString("en-IN")} sub={<Change now={now.calls} before={before.calls} />} />
          <SummaryCard
            tone="blue"
            icon={<PhoneOutgoing />}
            label="Calls answered"
            value={now.calls ? `${answered.now}%` : "—"}
            sub={before.calls && now.calls ? <Change now={answered.now} before={answered.before} format={(n) => `${n}%`} /> : null}
          />
          <SummaryCard
            tone="green"
            icon={<Trophy />}
            label="Deals won"
            value={now.won.toLocaleString("en-IN")}
            sub={
              <Stack direction="row" component="span" sx={{ columnGap: 1, flexWrap: "wrap" }}>
                <Change now={now.won} before={before.won} />
                {now.wonValue > 0 && <span>{rupees(now.wonValue)}</span>}
              </Stack>
            }
          />
        </SummaryRow>
        <Box sx={{ display: "grid", gap: 1.5, gridTemplateColumns: { xs: "minmax(0, 1fr)", lg: "repeat(2, minmax(0, 1fr))" } }}>
          <TrendPanel title={`New leads ${each}`} data={time} series={[{ key: "leads", name: "New leads" }]} empty="No new leads in this time." />
          <TrendPanel
            title={`Calls made ${each}`}
            data={time}
            series={[
              { key: "calls", name: "Calls made" },
              { key: "answered", name: "Answered" },
            ]}
            empty="No calls in this time. Calls made from the mobile app show here."
          />
          <Panel title="CRM funnel" hint="How far the new leads got.">
            {now.leads ? <Funnel steps={data.steps} /> : <Typography color="text.secondary">No new leads in this time.</Typography>}
          </Panel>
          <BarPanel
            title="Where they came from"
            rows={data.sources.slice(0, 8).map((s) => ({ label: s.label, n: s.leads, note: `${s.won} won` }))}
            empty="No new leads in this time."
          />
        </Box>
        <Box sx={{ display: "grid", gap: 1.5, alignItems: "start", gridTemplateColumns: { xs: "minmax(0, 1fr)", lg: everyone ? "repeat(2, minmax(0, 1fr))" : "minmax(0, 1fr)" } }}>
          <BestTime hours={data.hours} />
          {everyone && (
            <DataTable
              toolbar={
                <Typography component="h2" sx={{ fontSize: 17, fontWeight: 600, px: 1.75 }}>
                  Who did what
                </Typography>
              }
              rows={data.people}
              getRowId={(p) => p.id}
              minWidth={0}
              countLabel="people"
              columns={[
                { key: "name", label: "Name", mobile: "title", render: (p) => <b>{p.name}</b>, value: (p) => p.name },
                { key: "calls", label: "Calls made", align: "right", value: (p) => p.calls },
                { key: "answered", label: "Answered", align: "right", value: (p) => pct(p.answered, p.calls), render: (p) => (p.calls ? `${pct(p.answered, p.calls)}%` : "—") },
                { key: "talk", label: "Talk time", align: "right", value: (p) => p.talkSec, render: (p) => (p.talkSec ? talkTime(p.talkSec) : "—") },
                { key: "won", label: "Won", align: "right", value: (p) => p.won },
              ]}
              empty={{ icon: <UsersRound />, title: "No one has called yet", text: "Add a telecaller to see their calls here." }}
            />
          )}
        </Box>
      </Stack>
    </Box>
  );
}
