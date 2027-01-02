import { useEffect, useState } from "react";
import { useNavigate, useOutletContext, useSearchParams } from "react-router-dom";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Chip from "@mui/material/Chip";
import Typography from "@mui/material/Typography";
import { CalendarClock, ChartPie, ChartSpline, Clock, ClockAlert, Filter, Megaphone, PhoneCall, PhoneIncoming, Target, Trophy, UserPlus, UsersRound } from "lucide-react";
import { crmAPI } from "../services/api";
import { LoadingState } from "../components/common";
import { useFeedback } from "../components/Feedback";
import { Funnel, RangeToggle, RingPanel } from "../components/charts";
import { Panel } from "../components/parts";
import { Stat, StatRow } from "../components/stats";
import { count, rupees } from "../utils/plan";
import { useKeepFresh } from "../services/useKeepFresh";
import useDemo from "../utils/useDemo";
import useMay from "../utils/useMay";
import Analytics from "./Analytics";
import { CustomizeBar, Widget } from "./DashboardWidgets";
import { DEMO, hasStarted } from "./campaigns/words";
import { stageColor } from "./crm/pipelineStages";

const spanOf = (widget) => ({ s: 2, l: 6 })[widget.split(":")[1]] || 3; // of a row's six parts
const keyOf = (widget) => widget.split(":")[0];
const LEADS = "/dashboard/crm/leads";

// What came of every WhatsApp campaign, together; in the demo an example until the first one goes out
function CampaignPanel({ campaigns }) {
  const sent = campaigns.filter(hasStarted);
  const of = (key) => (sent.length ? sent : [DEMO.campaign]).reduce((sum, c) => sum + c.counts[key], 0);
  return (
    <Panel
      title="WhatsApp campaigns"
      hint={sent.length ? `${count(sent.length, "campaign")} so far.` : "Your own numbers show here once a campaign goes out."}
      action={!sent.length && <Chip size="small" label="Example" />}
    >
      <Funnel
        steps={[
          { label: "Sent", n: of("people") - of("waiting") },
          { label: "Delivered", n: of("delivered") },
          { label: "Read", n: of("read") },
          { label: "Replied", n: of("replied") },
        ]}
      />
    </Panel>
  );
}

// The graphs over time (Analytics.jsx), for whoever may see reports
// Each widget in the list they are added from: its icon, that icon's colour (theme.js), and what it says
const ABOUT = {
  newToday: [UserPlus, "blue", "Leads that came in today"],
  dueToday: [CalendarClock, "amber", "Who to call back today"],
  late: [ClockAlert, "red", "Follow-ups whose day has gone by"],
  calls: [PhoneCall, "green", "Calls your team made today"],
  won: [Trophy, "amber", "Deals closed this month, and their value"],
  open: [Target, "violet", "Every lead still being worked on"],
  answered: [PhoneIncoming, "teal", "Calls picked up today"],
  stages: [ChartPie, "violet", "Where your open leads stand now"],
  campaigns: [Megaphone, "rose", "Sent, delivered, read and replied"],
  leadsTrend: [ChartSpline, "blue", "New leads day by day"],
  callsTrend: [ChartSpline, "green", "Calls made and answered, day by day"],
  funnel: [Filter, "orange", "How far new leads got"],
  sources: [ChartPie, "teal", "Which source brings leads"],
  bestTime: [Clock, "sky", "The hour when most people pick up"],
  people: [UsersRound, "slate", "Calls, talk time and deals by person"],
};
const GRAPHS = { leadsTrend: "New leads over time", callsTrend: "Calls over time", funnel: "CRM funnel", sources: "Where they came from", bestTime: "Best time to call", people: "Who did what" };

// The first page: today, from their own leads and calls, then the same in graphs. Each person
// arranges their own, and the owner the one everybody else has
export default function Dashboard() {
  const navigate = useNavigate();
  const { admin } = useOutletContext();
  const { notify } = useFeedback();
  const may = useMay();
  const seesCampaigns = may("campaigns.read");
  const seesReports = may("reports.read");
  const isDemo = useDemo();
  const [campaigns, setCampaigns] = useState(null);
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [days, setDays] = useState(30);
  const [graphs, setGraphs] = useState(null);
  const [graphsError, setGraphsError] = useState("");
  // arranging it is a place of its own in the address (?customize), so Back leaves it
  const [params, setParams] = useSearchParams();
  const editing = params.has("customize");
  const [draft, setDraft] = useState(null); // the widgets as arranged so far; null: nothing changed
  const [forAll, setForAll] = useState(false);
  const [saving, setSaving] = useState(false);

  const load = () => crmAPI.dashboard().then(setData, (e) => setError(e.message));
  useEffect(() => {
    load();
  }, []);
  // today's numbers move while it stays open; not while it is being arranged
  useKeepFresh(() => editing || load(), 60000);

  useEffect(() => {
    if (!seesCampaigns) return undefined;
    let live = true;
    crmAPI
      .campaigns()
      .then((d) => live && setCampaigns(d.campaigns))
      .catch(() => {}); // the rest of the page does without
    return () => {
      live = false;
    };
  }, [seesCampaigns]);

  useEffect(() => {
    if (!seesReports) return undefined;
    let live = true;
    crmAPI
      .analytics(days)
      .then((r) => live && (setGraphs(r), setGraphsError("")))
      .catch((e) => live && setGraphsError(e.message));
    return () => {
      live = false;
    };
  }, [days, seesReports]);

  // left without saving, also with Back
  const [wasEditing, setWasEditing] = useState(editing);
  if (wasEditing !== editing) {
    setWasEditing(editing);
    setDraft(null);
    setForAll(false);
  }

  if (!data) return error ? <Alert severity="error">{error}</Alert> : <LoadingState />;
  // a card opens the very leads it counts
  const open = (view) => () => navigate(`${LEADS}?stage=all&view=${view}`);
  const card = (label, props) => ({ name: label, card: true, body: <Stat label={label} {...props} /> });
  const loading = graphs && graphs.days !== days; // the last numbers stay, faded, until the new ones come
  const graph = (key) =>
    graphs &&
    (key !== "people" || graphs.everyone) && {
      name: GRAPHS[key],
      timed: true,
      body: (
        <Box aria-busy={loading} sx={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr)", opacity: loading ? 0.5 : 1, transition: "opacity .15s" }}>
          <Analytics show={key} data={graphs} />
        </Box>
      ),
    };

  // Every widget this person may have (the keys: crmAnalyticsController)
  const all = {
    newToday: card("New leads today", { value: data.newToday, onClick: open("new") }),
    dueToday: card("Follow-ups today", { value: data.dueToday, onClick: open("due") }),
    late: card("Late follow-ups", { value: data.late, onClick: open("late") }),
    calls: card("Calls today", { value: data.calls, note: data.calls ? `${data.answered} answered` : "" }),
    won: card("Won this month", { value: data.won, note: data.wonValue ? rupees(data.wonValue) : "" }),
    open: card("Open leads", { value: data.stages.reduce((sum, s) => sum + s.n, 0), onClick: open("open") }),
    answered: card("Calls answered today", { value: data.answered, note: data.calls ? `of ${data.calls}` : "" }),
    stages: {
      name: "Open leads by stage",
      body: (
        <RingPanel
          title="Open leads by stage"
          rows={data.stages.map((s, i) => ({ label: s.label, n: s.n, color: stageColor(s.stage || (i ? "" : "new"), s.place ?? i) }))}
          unit={["open lead", "open leads"]}
          empty="No open leads."
        />
      ),
    },
    campaigns: campaigns && (isDemo || campaigns.some(hasStarted)) && { name: "WhatsApp campaigns", body: <CampaignPanel campaigns={campaigns} /> },
    ...Object.fromEntries(Object.keys(GRAPHS).map((key) => [key, graph(key)])),
  };
  // `chosen` may name some they can't have now (no campaign yet): kept, not shown. One with a size
  // of its own is "stages:l"
  const saved = data.widgets.mine || data.widgets.standard;
  const chosen = draft || saved;
  const keys = chosen.map(keyOf);
  const change = (fn) => setDraft((d) => fn(d || saved));
  const cards = chosen.filter((w) => all[keyOf(w)]?.card);
  const panels = chosen.filter((w) => all[keyOf(w)] && !all[keyOf(w)].card);

  const move = (key, target) =>
    change((list) => {
      const at = list.map(keyOf);
      const next = list.filter((w) => keyOf(w) !== key);
      next.splice(at.indexOf(target), 0, list[at.indexOf(key)]);
      return next;
    });
  const remove = (key) => change((list) => list.filter((w) => keyOf(w) !== key));
  const close = () => setParams({}, { replace: true });
  const save = async () => {
    const { standard } = data.widgets;
    // the same as the default: follow it, also when it changes later
    const widgets = !forAll && chosen.join() === standard.join() ? null : chosen;
    setSaving(true);
    try {
      await crmAPI.saveWidgets({ widgets, everyone: forAll });
      setData({ ...data, widgets: forAll ? { mine: null, standard: chosen } : { mine: widgets, standard } });
      notify(forAll ? "Saved for your team" : "Dashboard saved", "success");
      close();
    } catch (e) {
      notify(e.message || "Could not save the dashboard", "error");
    } finally {
      setSaving(false);
    }
  };
  // the last graph takes the half row left beside it too, until it is given a size
  const half = panels.reduce((sum, w) => sum + spanOf(w), 0) % 6 === 3;
  const widgets = (list, group) =>
    list.map((w, i) => {
      const key = keyOf(w);
      return (
        <Widget
          key={key}
          id={key}
          group={group}
          size={w.split(":")[1]}
          span={i === list.length - 1 && !w.includes(":") && half ? 6 : spanOf(w)}
          name={all[key].name}
          editing={editing}
          prev={list[i - 1] && keyOf(list[i - 1])}
          next={list[i + 1] && keyOf(list[i + 1])}
          onMove={move}
          onSize={(size) => change((now) => now.map((x) => (keyOf(x) === key ? `${key}:${size}` : x)))}
          onRemove={() => remove(key)}
        >
          {all[key].body}
        </Widget>
      );
    });

  return (
    <Box sx={{ display: "grid", gap: 1.5, gridTemplateColumns: "minmax(0, 1fr)" }}>
      {editing && (
        <CustomizeBar
          widgets={Object.keys(ABOUT).filter((k) => all[k]).map((k) => ({ key: k, name: all[k].name, card: all[k].card, about: ABOUT[k], on: keys.includes(k) }))}
          onAdd={(key) => change((list) => [...list, key])}
          onRemove={remove}
          onReset={() => setDraft(data.widgets.standard)}
          everyone={admin.isOwner ? forAll : null}
          onEveryone={setForAll}
          onCancel={close}
          onSave={save}
          saving={saving}
        />
      )}
      {cards.length > 0 && <StatRow sx={{ display: "flex", flexWrap: "wrap" }}>{widgets(cards, "card")}</StatRow>}
      {!editing && panels.some((w) => all[keyOf(w)].timed) && (
        <Box sx={{ justifySelf: { sm: "start" } }}>
          <RangeToggle value={days} onChange={setDays} />
        </Box>
      )}
      {graphsError && <Alert severity="error">{graphsError}</Alert>}
      {/* dense: a small one further down fills the place left beside two others */}
      <Box sx={{ display: "grid", gap: 1.5, gridTemplateColumns: { xs: "minmax(0, 1fr)", lg: "repeat(6, minmax(0, 1fr))" }, gridAutoFlow: "dense" }}>{widgets(panels, "panel")}</Box>
      {seesReports && !graphs && !graphsError && <LoadingState text="Loading the graphs..." />}
      {!editing && !cards.length && !panels.length && (
        <Typography color="text.secondary" sx={{ textAlign: "center", py: 8 }}>
          Your dashboard is empty. Press Customize and add what you want to see.
        </Typography>
      )}
    </Box>
  );
}
