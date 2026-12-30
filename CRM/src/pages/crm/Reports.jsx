import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import { CalendarCheck, Download, FileText, Headset, PhoneCall, PhoneOutgoing, Trophy, UsersRound } from "lucide-react";
import { isTelecaller, leadAPI } from "../../services/api";
import { downloadCsv } from "../../services/csv";
import DataTable from "../../components/DataTable";
import { BarPanel, TrendPanel } from "../../components/charts";
import { LoadingState, SummaryCard, SummaryRow } from "../../components/common";
import { toInputDate } from "../../utils/format";
import { filterSelect, ICON_BUTTON, names } from "./filters";
import { talkTime } from "./labels";

// first: what the table's first column is
const VIEWS = {
  month: { label: "Monthly", first: "Month" },
  day: { label: "Daily", first: "Date" },
  telecaller: { label: "Telecallers", first: "Telecaller", people: true },
  office: { label: "Office", first: "Name", people: true },
  source: { label: "Sources", first: "Source" },
};
const EMPTY = {
  telecaller: { icon: <Headset />, title: "No telecallers yet", text: "Add a telecaller to see their calls here." },
  office: { icon: <UsersRound />, title: "Nothing in this time", text: "Choose a longer time." },
  source: { icon: <UsersRound />, title: "No leads in this time", text: "Choose a longer time." },
};

const plain = (n) => n.toLocaleString("en-IN");
const rupees = (n) => `₹${plain(n)}`;
const pct = (part, whole) => Math.round((part / whole) * 100);

// "2026-12", or that many months before it
const month = (back = 0) => {
  const now = new Date();
  return toInputDate(new Date(now.getFullYear(), now.getMonth() - back, 1)).slice(0, 7);
};
const inWords = (day, style) => new Date(`${day}T12:00:00`).toLocaleDateString("en-IN", style);
const monthName = (key) => inWords(`${key}-01`, { month: "long", year: "numeric" });
// What each view can look at: a table of months needs several, a table of days one
const LAST = { "last-12": "Last 12 months", "last-6": "Last 6 months", "last-3": "Last 3 months" };
const periodsFor = (view) => {
  const single = Object.fromEntries(Array.from({ length: 12 }, (_, i) => [month(i), monthName(month(i))]));
  return view === "month" ? LAST : view === "day" ? single : { ...LAST, ...single };
};

// A row's name, its short one under a chart, and its full one: the month and the day that are not over yet say so
const named = (row, view) => {
  if (view !== "month" && view !== "day") return { name: row.name, label: row.name, title: row.name };
  const [date, short, long, now] =
    view === "month"
      ? [`${row.key}-01`, { month: "short" }, { month: "short", year: "numeric" }, month()]
      : [row.key, { day: "numeric", month: "short" }, { weekday: "short", day: "numeric", month: "short" }, toInputDate()];
  const name = inWords(date, long);
  return { name, label: inWords(date, short), title: row.key === now ? `${name}, so far` : name, open: row.key === now };
};

const number = (key, label) => ({ key, label, align: "right", value: (r) => r[key], render: (r) => plain(r[key]) });
// file: the column's name and value in the downloaded file, where they are not the table's
const columnsFor = (view, steps, withCalls) =>
  [
    {
      key: "title",
      label: VIEWS[view].first,
      mobile: "title",
      value: (r) => (view === "month" || view === "day" ? r.key : r.name),
      render: (r) => (
        <Box sx={{ fontWeight: 600, whiteSpace: view === "month" || view === "day" ? "nowrap" : "normal" }}>
          {r.name}
          {r.open && <Box sx={{ fontWeight: 400, fontSize: 13, color: "text.secondary" }}>So far</Box>}
        </Box>
      ),
      file: [VIEWS[view].first, (r) => r.title],
    },
    number("leads", "New leads"),
    withCalls && number("calls", "Calls made"),
    withCalls && {
      key: "answered",
      label: "Answered",
      align: "right",
      value: (r) => (r.calls ? pct(r.answered, r.calls) : null),
      render: (r) => (r.calls ? `${pct(r.answered, r.calls)}%` : "—"),
      file: ["Answered %", (r) => (r.calls ? pct(r.answered, r.calls) : "")],
    },
    withCalls && {
      key: "talk",
      label: "Talk time",
      align: "right",
      value: (r) => r.seconds,
      render: (r) => (r.seconds ? talkTime(r.seconds) : "—"),
      file: ["Talk time (minutes)", (r) => Math.round(r.seconds / 60)],
    },
    steps.meetings && number("meetings", steps.meetings),
    steps.proposals && number("proposals", steps.proposals),
    number("won", "Deals won"),
    { key: "wonValue", label: "Won value", align: "right", value: (r) => r.wonValue, render: (r) => (r.wonValue ? rupees(r.wonValue) : "—") },
  ].filter(Boolean);

// The same numbers by month, day, person or source: on the screen, and as a file for Excel
export default function Reports() {
  const [params, setParams] = useSearchParams();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  // someone who sees only their own work has nobody to list
  const views = Object.keys(VIEWS).filter((v) => data?.everyone !== false || !VIEWS[v].people);
  const view = views.includes(params.get("by")) ? params.get("by") : "month";
  const { people } = VIEWS[view];
  const by = people ? "person" : view;
  const periods = periodsFor(view);
  const period = periods[params.get("period")] ? params.get("period") : view === "month" ? "last-12" : month();
  const [from, to] = LAST[period] ? [month(Number(period.slice(5)) - 1), month()] : [period, period];
  const query = new URLSearchParams({ by, from, to, person: (!people && params.get("person")) || "" }).toString();

  useEffect(() => {
    let live = true;
    leadAPI
      .report(Object.fromEntries(new URLSearchParams(query)))
      .then((r) => live && (setData({ ...r, query }), setError("")))
      .catch((e) => live && setError(e.message));
    return () => {
      live = false;
    };
  }, [query]);

  if (error && !data) return <Alert severity="error">{error}</Alert>;
  if (!data) return <LoadingState text="Loading the report..." />;

  const show = (next) =>
    setParams(Object.fromEntries(Object.entries({ by: view, period: params.get("period"), person: params.get("person"), ...next }).filter(([, v]) => v)));
  const ready = data.by === by; // else the rows of another view, until the new ones come
  const rows = (ready ? data.rows : []).filter((r) => !people || r.caller === (view === "telecaller")).map((r) => ({ ...r, ...named(r, view) }));
  const overTime = view === "month" || view === "day";
  // leads come from a source, calls don't; and most office people make none from the app
  const withCalls = view !== "source" && (view !== "office" || rows.some((r) => r.calls));
  const columns = columnsFor(view, data.steps, withCalls);
  const total = rows.reduce((sum, r) => Object.fromEntries(Object.entries(sum).map(([k, n]) => [k, n + r[k]])), { leads: 0, calls: 0, answered: 0, seconds: 0, meetings: 0, proposals: 0, won: 0, wonValue: 0 });
  const listed = overTime ? [...rows].reverse() : rows; // the newest on top

  const download = () => {
    const file = columns.map((c) => c.file || [c.label, c.value]);
    const who = data.people.find((p) => p._id === params.get("person") && !people)?.username;
    downloadCsv(`${[VIEWS[view].label, "report", who, periods[period]].filter(Boolean).join(" ").toLowerCase().replace(/\s+/g, "-")}.csv`, [
      file.map(([name]) => name),
      ...[...listed, { ...total, title: "Total" }].map((r) => file.map(([, get]) => get(r))),
    ]);
  };
  // A month opens its days, a person their months
  const open = view === "month" ? (r) => show({ by: "day", period: r.key }) : people ? (r) => data.people.some((p) => p._id === r.key) && show({ by: "month", person: r.key }) : undefined;
  const bars = (key, note) =>
    [...rows]
      .sort((a, b) => b[key] - a[key])
      .slice(0, 10)
      .map((r) => ({ label: r.label, n: r[key], note: note(r) }));

  return (
    <Box>
      <Stack direction="row" sx={{ flexWrap: "wrap", alignItems: "center", gap: 1.5, mb: 1.5 }}>
        {/* on a phone all five in one row, from edge to edge */}
        <ToggleButtonGroup
          exclusive
          value={view}
          onChange={(_, v) => v && show({ by: v })}
          aria-label="Report by"
          sx={{ flexWrap: "nowrap", overflowX: "auto", width: { xs: "100%", sm: "auto" }, "& button": { flex: { xs: "1 0 auto", sm: "none" }, px: { xs: 0.75, sm: 1.75 }, fontSize: { xs: 13.5, sm: 14 }, whiteSpace: "nowrap" } }}
        >
          {views.map((v) => (
            <ToggleButton key={v} value={v}>
              {VIEWS[v].label}
            </ToggleButton>
          ))}
        </ToggleButtonGroup>
        <Stack direction="row" sx={{ flex: { xs: "1 1 100%", sm: "1 1 340px" }, flexWrap: { xs: "wrap", sm: "nowrap" }, justifyContent: "flex-end", alignItems: "center", gap: 1.5 }}>
          {filterSelect("Period", period, (v) => show({ period: v }), periods, 160, null)}
          {/* one or the other: picking a telecaller clears the owner */}
          {!people && data.everyone && filterSelect("Owner", params.get("person"), (v) => show({ person: v }), names(data.people.filter((p) => !isTelecaller(p))))}
          {!people && data.people.some(isTelecaller) && filterSelect("Telecaller", params.get("person"), (v) => show({ person: v }), names(data.people.filter(isTelecaller)))}
          <Button variant="outlined" onClick={download} disabled={!rows.length} title="Download for Excel" aria-label="Download for Excel" sx={ICON_BUTTON}>
            <Download size={18} />
          </Button>
        </Stack>
      </Stack>
      {error && (
        <Alert severity="error" sx={{ mb: 1.5 }}>
          {error}
        </Alert>
      )}
      {!ready ? (
        !error && <LoadingState text="Loading the report..." />
      ) : (
        <Stack
          spacing={1.5}
          aria-busy={data.query !== query}
          // nine columns fit a small laptop only with less room between them
          sx={{ opacity: data.query === query ? 1 : 0.5, transition: "opacity .15s", "@media (max-width: 1400px)": { "& .MuiTableCell-root:not(:first-of-type, :last-of-type)": { px: 0.75 } } }}
        >
          <SummaryRow sx={{ mb: 0 }}>
            <SummaryCard tone="amber" icon={<UsersRound />} label="New leads" value={plain(total.leads)} />
            {withCalls ? (
              <>
                <SummaryCard tone="violet" icon={<PhoneCall />} label="Calls made" value={plain(total.calls)} sub={total.seconds ? `${talkTime(total.seconds)} of talk` : null} />
                <SummaryCard tone="blue" icon={<PhoneOutgoing />} label="Calls answered" value={total.calls ? `${pct(total.answered, total.calls)}%` : "—"} />
              </>
            ) : (
              <>
                {data.steps.meetings && <SummaryCard tone="violet" icon={<CalendarCheck />} label={data.steps.meetings} value={plain(total.meetings)} />}
                {data.steps.proposals && <SummaryCard tone="blue" icon={<FileText />} label={data.steps.proposals} value={plain(total.proposals)} />}
              </>
            )}
            <SummaryCard tone="green" icon={<Trophy />} label="Deals won" value={plain(total.won)} sub={total.wonValue ? rupees(total.wonValue) : null} />
          </SummaryRow>
          <DataTable
            key={view}
            rows={listed}
            getRowId={(r) => r.key}
            columns={columns}
            onRowClick={open}
            pageSize={50}
            minWidth={820}
            countLabel={{ month: "months", day: "days", source: "sources" }[view] || "people"}
            empty={EMPTY[view]}
          />
          <Box sx={{ display: "grid", gap: 1.5, gridTemplateColumns: { xs: "minmax(0, 1fr)", lg: "repeat(2, minmax(0, 1fr))" } }}>
            {overTime ? (
              <>
                <TrendPanel
                  title={`Leads each ${view}`}
                  first={VIEWS[view].first}
                  data={rows}
                  series={[
                    { key: "leads", name: "New leads" },
                    { key: "won", name: "Deals won" },
                  ]}
                  empty="No new leads in this time."
                />
                <TrendPanel
                  title={`Calls each ${view}`}
                  first={VIEWS[view].first}
                  data={rows}
                  series={[
                    { key: "calls", name: "Calls made" },
                    { key: "answered", name: "Answered" },
                  ]}
                  empty="No calls in this time. Calls made from the mobile app show here."
                />
              </>
            ) : (
              <>
                {view === "telecaller" ? (
                  <BarPanel title="Calls made" rows={bars("calls", (r) => (r.calls ? `${pct(r.answered, r.calls)}% answered` : ""))} empty="No calls in this time. Calls made from the mobile app show here." />
                ) : (
                  <BarPanel title="New leads" rows={bars("leads", (r) => `${plain(r.won)} won`)} empty="No new leads in this time." />
                )}
                <BarPanel title="Deals won" rows={bars("won", (r) => (r.wonValue ? rupees(r.wonValue) : ""))} empty="No deals won in this time." />
              </>
            )}
          </Box>
        </Stack>
      )}
    </Box>
  );
}
