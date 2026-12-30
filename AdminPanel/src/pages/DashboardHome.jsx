import { useEffect, useState } from "react";
import { useOutletContext, useSearchParams } from "react-router-dom";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import MenuItem from "@mui/material/MenuItem";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { useTheme } from "@mui/material/styles";
import { FileText, Mail, MousePointer2 } from "lucide-react";
import { analyticsAPI, getBlogSite } from "../services/api";
import { Growth, Sparkline, TrendPanel } from "../components/charts";
import { LoadingState, SummaryCard, SummaryRow } from "../components/common";
import { useFeedback } from "../components/Feedback";
import FinanceOverview from "./finance/FinanceOverview";
import { CustomizeBar, Widget } from "./DashboardWidgets";
import { CrmClients, Waiting } from "./DashboardWork";

const plain = (n) => n.toLocaleString("en-IN");

const TRAFFIC_RANGES = [
  { value: "24h", label: "Last 24 hours", hours: 24 },
  { value: "7d", label: "Last 7 days", days: 7 },
  { value: "30d", label: "Last 30 days", days: 30 },
  { value: "60d", label: "Last 60 days", days: 60 },
];

function TrafficTrend({ website }) {
  const [value, setValue] = useState("7d");
  const [points, setPoints] = useState(null);
  const range = TRAFFIC_RANGES.find((r) => r.value === value);

  useEffect(() => {
    let live = true;
    const { hours, days } = TRAFFIC_RANGES.find((r) => r.value === value);
    (hours ? analyticsAPI.getHourly({ website, hours }) : analyticsAPI.getOverview({ website, days }))
      .then((res) => {
        if (!live) return;
        setPoints(
          hours
            ? res.hourlyViews.map((h) => ({ n: h.views, label: new Date(h.time).toLocaleTimeString("en-IN", { hour: "numeric" }) }))
            : res.dailyViews.map((d) => ({ n: d.views, label: new Date(`${d.date}T12:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric" }) })),
        );
      })
      .catch(() => live && setPoints([]));
    return () => {
      live = false;
    };
  }, [website, value]);

  return (
    <TrendPanel
      title="Traffic Trend"
      hint={`Pages opened on the website, ${range.label.toLowerCase()}.`}
      data={points}
      series={[{ key: "n", name: "Traffic" }]}
      empty="No visits in this time."
      action={
        <TextField
          select
          value={value}
          onChange={(e) => setValue(e.target.value)}
          sx={{ width: 148, flexShrink: 0 }}
          slotProps={{ htmlInput: { "aria-label": "Days to show" } }}
        >
          {TRAFFIC_RANGES.map((r) => (
            <MenuItem key={r.value} value={r.value}>
              {r.label}
            </MenuItem>
          ))}
        </TextField>
      }
    />
  );
}

export default function DashboardHome() {
  const { admin, canSeeBills } = useOutletContext() || {};
  const { notify } = useFeedback();
  const theme = useTheme();
  const website = getBlogSite();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  // arranging it is a place of its own in the address (?customize), so Back leaves it
  const [params, setParams] = useSearchParams();
  const editing = params.has("customize");
  const [draft, setDraft] = useState(null); // the widgets as arranged so far; null: nothing changed
  const [everyone, setEveryone] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let live = true;
    analyticsAPI
      .getHome(website)
      .then((r) => live && setData(r))
      .catch((e) => live && setError(e.message));
    return () => {
      live = false;
    };
  }, [website]);
  useEffect(() => {
    if (editing) return;
    setDraft(null);
    setEveryone(false);
  }, [editing]);

  if (error) return <Alert severity="error">{error}</Alert>;
  if (!data) return <LoadingState text="Loading your dashboard..." />;

  const { secondary, info, success } = theme.palette;
  const week = "in last 7 days";
  const card = (key, label, { line, since = week, ...more }) =>
    data[key] && {
      name: label,
      card: true,
      body: (
        <SummaryCard
          label={label}
          {...more}
          value={plain(data[key].total)}
          sub={<Growth now={data[key].total} before={data[key].before} since={since} />}
          trend={<Sparkline id={key} data={data[key].trend.map((views) => ({ views }))} color={line} sx={{ flex: "none", width: { xs: 56, sm: 72 }, height: 23 }} />}
        />
      ),
    };
  const panel = (allowed, name, body) => allowed && { name, body };
  const isSuper = admin?.role === "super";

  // Every widget this person may have; the server leaves out the numbers they may not see
  const all = {
    enquiries: card("enquiries", "Total Enquiries", { icon: <Mail />, tone: "violet", line: secondary.main, to: "/dashboard/enquiries" }),
    blogs: card("blogs", "Total Blogs", { icon: <FileText />, tone: "blue", line: info.main, to: "/dashboard/blogs" }),
    traffic: card("traffic", "Website Traffic", { icon: <MousePointer2 />, tone: "green", line: success.main, since: "vs last week", to: "/dashboard/traffic" }),
    finance: panel(canSeeBills, "Finance Overview", <FinanceOverview />),
    trafficTrend: panel(data.traffic, "Traffic Trend", <TrafficTrend website={website} />),
    waiting: panel(true, "Needs your attention", <Waiting items={data.waiting} />),
    beeLeads: panel(isSuper, "CRM clients", <CrmClients />),
  };
  // `chosen` may name some they can't have here (Finance on another website): kept, not shown
  const saved = data.widgets.mine || data.widgets.standard;
  const chosen = draft || saved;
  const change = (fn) => setDraft((d) => fn(d || saved));
  const cards = chosen.filter((k) => all[k]?.card);
  const panels = chosen.filter((k) => all[k] && !all[k].card);

  const move = (key, target) =>
    change((list) => {
      const next = list.filter((k) => k !== key);
      next.splice(list.indexOf(target), 0, key);
      return next;
    });
  const close = () => setParams({}, { replace: true });
  const save = async () => {
    const { standard } = data.widgets;
    // the same as the default: follow it, also when it changes later
    const widgets = !everyone && chosen.join() === standard.join() ? null : chosen;
    setSaving(true);
    try {
      await analyticsAPI.saveWidgets({ widgets, everyone });
      setData({ ...data, widgets: everyone ? { mine: null, standard: chosen } : { mine: widgets, standard } });
      notify(everyone ? "Saved as the default" : "Dashboard saved", "success");
      close();
    } catch (e) {
      notify(e.message || "Could not save the dashboard", "error");
    } finally {
      setSaving(false);
    }
  };
  const widgets = (keys, group) =>
    keys.map((key, i) => (
      <Widget
        key={key}
        id={key}
        group={group}
        name={all[key].name}
        editing={editing}
        prev={keys[i - 1]}
        next={keys[i + 1]}
        onMove={move}
        onRemove={() => change((list) => list.filter((k) => k !== key))}
      >
        {all[key].body}
      </Widget>
    ));

  return (
    <Box sx={{ display: "grid", gap: 1.5, gridTemplateColumns: "minmax(0, 1fr)" }}>

      {editing && (
        <CustomizeBar
          hidden={Object.keys(all).filter((k) => all[k] && !chosen.includes(k)).map((k) => [k, all[k].name])}
          onAdd={(key) => change((list) => [...list, key])}
          onReset={() => setDraft(data.widgets.standard)}
          everyone={isSuper ? everyone : null}
          onEveryone={setEveryone}
          onCancel={close}
          onSave={save}
          saving={saving}
        />
      )}

      {cards.length > 0 && <SummaryRow sx={{ mb: 0 }}>{widgets(cards, "card")}</SummaryRow>}

      {/* two to a row; an odd one at the end takes the whole row */}
      <Box
        sx={{
          display: "grid",
          gap: 1.5,
          gridTemplateColumns: { xs: "minmax(0, 1fr)", lg: "repeat(2, minmax(0, 1fr))" },
          "& > :last-of-type:nth-of-type(odd)": { gridColumn: "1 / -1" },
        }}
      >
        {widgets(panels, "panel")}
      </Box>

      {!editing && !cards.length && !panels.length && (
        <Typography color="textSecondary" sx={{ textAlign: "center", py: 8 }}>
          Your dashboard is empty. Press Customize and add what you want to see.
        </Typography>
      )}
    </Box>
  );
}
