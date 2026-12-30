import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { useTheme } from "@mui/material/styles";
import { Download, FileText, Layers, List, Mail, MonitorSmartphone, MousePointerClick, UsersRound } from "lucide-react";
import { analyticsAPI, getBlogSite } from "../services/api";
import { downloadCsv } from "../services/csv";
import { Growth, RangeToggle, Sparkline, TrendPanel } from "../components/charts";
import { LoadingState, Panel, SummaryCard, SummaryRow } from "../components/common";

const plain = (n) => n.toLocaleString("en-IN");
const share = (part, whole) => (whole ? Math.round((part / whole) * 1000) / 10 : 0);
const shortDate = (key) => new Date(`${key}T12:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short" });

// One bar for each name, biggest first
function Bars({ rows, empty, name = (r) => r.label }) {
  const max = Math.max(...rows.map((r) => r.n), 1);
  if (!rows.length) return <Typography color="text.secondary">{empty}</Typography>;
  return (
    <Box component="dl" sx={{ m: 0, display: "grid", gridTemplateColumns: "minmax(0, 1fr) auto", columnGap: 1.5, rowGap: 0.75, fontSize: 14 }}>
      {rows.map((r) => (
        <Box key={r.label} sx={{ display: "contents" }}>
          <Typography component="dt" noWrap title={r.label} sx={{ fontSize: 14 }}>
            {name(r)}
          </Typography>
          <Box component="dd" sx={{ m: 0, fontWeight: 600, textAlign: "right" }}>
            {plain(r.n)}
          </Box>
          <Box aria-hidden sx={{ gridColumn: "1 / -1", height: 8, mb: 1, borderRadius: 999, bgcolor: "action.hover", overflow: "hidden" }}>
            <Box sx={{ height: "100%", width: `${(r.n / max) * 100}%`, bgcolor: "primary.main", borderRadius: 999 }} />
          </Box>
        </Box>
      ))}
    </Box>
  );
}

const PAGE_NAMES = { "/": "Home page" };
const DEVICE_NAMES = { mobile: "Phone", desktop: "Computer", tablet: "Tablet", other: "Other" };

// The website as a business sees it: who came, what they looked at, who asked
export default function Analytics() {
  const navigate = useNavigate();
  const theme = useTheme();
  const website = getBlogSite();
  const [days, setDays] = useState(30);
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let live = true;
    analyticsAPI
      .getSummary({ website, days })
      .then((r) => live && (setData(r), setError("")))
      .catch((e) => live && setError(e.message));
    return () => {
      live = false;
    };
  }, [website, days]);

  if (error && !data) return <Alert severity="error">{error}</Alert>;
  if (!data) return <LoadingState text="Loading analytics..." />;

  const { now, before, daily } = data;
  const loading = data.days !== days; // the last numbers stay, faded, until the new ones come
  const asked = { now: share(now.enquiries, now.visitors), before: share(before.enquiries, before.visitors) };
  const today = daily.at(-1).date;
  const points = daily.map((d) => ({ ...d, label: shortDate(d.date), title: `${shortDate(d.date)}${d.date === today ? ", so far" : ""}` }));
  // The small line beside a card's number: 7 to 12 points, so a longer time takes a few days together
  const step = Math.ceil(daily.length / 12);
  const parts = Array.from({ length: Math.floor(daily.length / step) }, (_, i) => daily.slice(daily.length - (i + 1) * step, daily.length - i * step)).reverse();
  const sum = (list, key) => list.reduce((n, d) => n + d[key], 0);
  const trend = (value, color) => (
    <Sparkline id={color} data={parts.map((list) => ({ views: typeof value === "string" ? sum(list, value) : value(list) }))} color={theme.palette[color].main} sx={{ flex: "none", width: { xs: 56, sm: 72 }, height: 23 }} />
  );

  return (
    <Box>
      <Stack direction="row" sx={{ flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 1.5, mb: 1.5 }}>
        <RangeToggle value={days} onChange={setDays} />
        <Stack direction="row" sx={{ gap: 1.5, ml: "auto" }}>
          <Button variant="outlined" startIcon={<List size={18} />} onClick={() => navigate("/dashboard/traffic/visits")} sx={{ minHeight: 40 }}>
            All visits
          </Button>
          <Button
            variant="outlined"
            title="Download for Excel"
            aria-label="Download for Excel"
            sx={{ minWidth: 0, width: 40, height: 40, p: 0, borderColor: "divider", color: "text.primary" }}
            onClick={() =>
              downloadCsv(`analytics-${website}-${data.days}-days.csv`, [
                ["Date", "Visitors", "Pages opened", "Enquiries"],
                ...daily.map((d) => [d.date, d.visitors, d.views, d.enquiries]),
              ])
            }
          >
            <Download size={18} />
          </Button>
        </Stack>
      </Stack>
      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}
      <Stack spacing={1.5} aria-busy={loading} sx={{ opacity: loading ? 0.5 : 1, transition: "opacity .15s" }}>
        <SummaryRow sx={{ mb: 0 }}>
          <SummaryCard
            tone="violet"
            label="Visitors"
            value={plain(now.visitors)}
            icon={<UsersRound />}
            sub={<Growth now={now.visitors} before={before.visitors} />}
            trend={trend("visitors", "secondary")}
          />
          <SummaryCard
            tone="amber"
            label="Enquiries"
            value={plain(now.enquiries)}
            icon={<Mail />}
            sub={<Growth now={now.enquiries} before={before.enquiries} />}
            trend={trend("enquiries", "primary")}
          />
          <SummaryCard
            tone="blue"
            label="Visitors who enquired"
            value={now.visitors ? `${asked.now}%` : "—"}
            icon={<MousePointerClick />}
            sub={now.visitors && before.visitors ? <Growth now={asked.now} before={asked.before} said={`${asked.before}% before`} /> : ""}
            trend={trend((list) => share(sum(list, "enquiries"), sum(list, "visitors")), "info")}
          />
          <SummaryCard
            tone="green"
            label="Pages opened"
            value={plain(now.views)}
            icon={<FileText />}
            sub={<Growth now={now.views} before={before.views} />}
            trend={trend("views", "success")}
          />
        </SummaryRow>
        <Box sx={{ display: "grid", gap: 1.5, gridTemplateColumns: { xs: "minmax(0, 1fr)", lg: "repeat(2, minmax(0, 1fr))" } }}>
          <TrendPanel
            title="Visitors each day"
            hint="People who came to the website."
            data={points}
            series={[
              { key: "visitors", name: "Visitors" },
              { key: "views", name: "Pages opened", tipOnly: true },
            ]}
            empty="No visits in this time."
          />
          <TrendPanel
            title="Enquiries each day"
            hint="People who wrote to you from the website."
            data={points}
            series={[{ key: "enquiries", name: "Enquiries" }]}
            empty="No enquiries in this time."
          />
        </Box>
        <Box sx={{ display: "grid", gap: 1.5, gridTemplateColumns: { xs: "minmax(0, 1fr)", md: "repeat(3, minmax(0, 1fr))" } }}>
          <Panel icon={<FileText />} title="Most opened pages" hint="What people look at the most.">
            <Bars rows={data.pages} name={(r) => PAGE_NAMES[r.label] || r.label} empty="No visits in this time." />
          </Panel>
          <Panel icon={<Layers />} title="What they asked for" hint="The service chosen in the form.">
            <Bars rows={data.services} empty="No enquiries in this time." />
          </Panel>
          <Panel icon={<MonitorSmartphone />} title="Pages opened on" hint="Phone, computer or tablet.">
            <Bars rows={data.devices} name={(r) => DEVICE_NAMES[r.label] || r.label} empty="No visits in this time." />
          </Panel>
        </Box>
      </Stack>
    </Box>
  );
}
