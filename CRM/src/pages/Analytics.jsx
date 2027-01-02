import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { UsersRound } from "lucide-react";
import DataTable from "../components/DataTable";
import { Change, Funnel, RingPanel, TrendPanel } from "../components/charts";
import { Panel } from "../components/parts";
import { byTime, eachText } from "../utils/format";
import { count, rupees } from "../utils/plan";
import { talkTime } from "./crm/labels";

const pct = (part, whole) => (whole ? Math.round((part / whole) * 100) : 0);
const hourText = (h) => `${h % 12 || 12} ${h < 12 ? "am" : "pm"}`;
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

// The whole time's numbers, under a chart's name. items: [[text, now, before, format?]]
const InAll = ({ items }) => (
  <Stack direction="row" component="span" sx={{ columnGap: 2, flexWrap: "wrap" }}>
    {items.map(([text, now, before, format]) => (
      <Stack key={text} direction="row" component="span" sx={{ columnGap: 0.75 }}>
        <Box component="span" sx={{ color: "text.primary" }}>{text}</Box>
        <Change now={now} before={before} format={format} />
      </Stack>
    ))}
  </Stack>
);

// One of the Dashboard's graphs over time. show: its widget key; data: crmAPI.analytics
export default function Analytics({ show, data }) {
  const { now, before } = data;
  const today = data.days === 1; // by the hour
  const each = today ? "today" : eachText(data.days);
  const time = today ? data.daily.map((h) => ({ ...h, label: hourText(h.hour) })) : byTime(data.daily, ["leads", "calls", "answered"]);
  const first = today ? "Time" : "Date";
  const answered = { now: pct(now.answered, now.calls), before: pct(before.answered, before.calls) };

  if (show === "leadsTrend")
    return (
      <TrendPanel
        title={`New leads ${each}`}
        hint={
          <InAll
            items={[
              [count(now.leads, "new lead"), now.leads, before.leads],
              [`${count(now.won, "deal")} won${now.wonValue > 0 ? `, ${rupees(now.wonValue)}` : ""}`, now.won, before.won],
            ]}
          />
        }
        data={time}
        series={[{ key: "leads", name: "New leads" }]}
        first={first}
        empty="No new leads in this time."
      />
    );
  if (show === "callsTrend")
    return (
      <TrendPanel
        title={`Calls made ${each}`}
        hint={
          <InAll
            items={[
              [count(now.calls, "call"), now.calls, before.calls],
              ...(now.calls && before.calls ? [[`${answered.now}% answered`, answered.now, answered.before, (n) => `${n}%`]] : []),
            ]}
          />
        }
        data={time}
        series={[
          { key: "calls", name: "Calls made" },
          { key: "answered", name: "Answered" },
        ]}
        first={first}
        empty="No calls in this time. Calls made from the mobile app show here."
      />
    );
  if (show === "funnel")
    return (
      <Panel title="CRM funnel" hint="How far the new leads got.">
        {now.leads ? <Funnel steps={data.steps} /> : <Typography color="text.secondary">No new leads in this time.</Typography>}
      </Panel>
    );
  if (show === "sources")
    return (
      <RingPanel
        title="Where they came from"
        rows={data.sources.map((s) => ({ label: s.label, n: s.leads, won: s.won }))}
        unit={["new lead", "new leads"]}
        note={(r) => `${r.won} won`}
        empty="No new leads in this time."
      />
    );
  if (show === "bestTime") return <BestTime hours={data.hours} />;
  return (
    <DataTable
      toolbar={
        <Typography component="h2" sx={{ fontSize: 17, fontWeight: 500, px: 1.75 }}>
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
  );
}
