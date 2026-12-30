import { useEffect, useState } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { Headset, PhoneCall, PhoneOutgoing, UsersRound } from "lucide-react";
import { Change, RangeToggle, TrendPanel } from "../../components/charts";
import { SummaryCard, SummaryRow } from "../../components/common";
import { companyAPI } from "../../services/api";
import { byTime, count, eachText, TWO } from "./plan";

const plain = (n) => n.toLocaleString("en-IN");
const pct = (part, whole) => (whole ? Math.round((part / whole) * 100) : 0);

// The work a client does in the CRM (company: its id).
// telecallers, phones: how many there are now
export default function UseAnalytics({ company, telecallers, phones }) {
  const [days, setDays] = useState(30);
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let live = true;
    companyAPI
      .use(days, company)
      .then((r) => live && (setData(r), setError("")))
      .catch((e) => live && setError(e.message));
    return () => {
      live = false;
    };
  }, [days, company]);

  const { now, before } = data || {};
  const loading = data?.days !== days; // the last numbers stay, faded, until the new ones come
  const each = data && eachText(data.days);
  const time = data && byTime(data.daily, ["leads", "calls", "answered"]);
  const answered = data && { now: pct(now.answered, now.calls), before: pct(before.answered, before.calls) };

  return (
    <Box component="section">
      <Stack direction="row" sx={{ justifyContent: "space-between", alignItems: "center", gap: 1.5, flexWrap: "wrap", mt: 1.5, mb: 1.5 }}>
        <Box>
          <Typography variant="h6" component="h2">
            Calls and leads
          </Typography>
          {data && (
            <Typography color="textSecondary" sx={{ fontSize: 14.5 }}>
              Compared with the {data.days === 84 ? "12 weeks" : `${data.days} days`} before
            </Typography>
          )}
        </Box>
        <RangeToggle value={days} onChange={setDays} />
      </Stack>
      {error && (
        <Alert severity="error" sx={{ mb: 1.5 }}>
          {error}
        </Alert>
      )}
      {data && (
        <Stack spacing={1.5} aria-busy={loading} sx={{ opacity: loading ? 0.5 : 1, transition: "opacity .15s" }}>
          <SummaryRow sx={{ mb: 0 }}>
            <SummaryCard tone="violet" icon={<PhoneCall />} label="Calls made" value={plain(now.calls)} sub={<Change now={now.calls} before={before.calls} />} />
            <SummaryCard
              tone="green"
              icon={<PhoneOutgoing />}
              label="Calls answered"
              value={now.calls ? `${answered.now}%` : "—"}
              sub={now.calls && before.calls ? <Change now={answered.now} before={answered.before} format={(n) => `${n}%`} /> : null}
            />
            <SummaryCard tone="amber" icon={<UsersRound />} label="New leads" value={plain(now.leads)} sub={<Change now={now.leads} before={before.leads} />} />
            <SummaryCard tone="blue" icon={<Headset />} label="Telecallers now" value={plain(telecallers)} sub={phones ? `${count(phones, "phone")} with the app` : "No phone with the app yet"} />
          </SummaryRow>
          <Box sx={TWO}>
            <TrendPanel
              title={`Calls made ${each}`}
              data={time}
              series={[
                { key: "calls", name: "Calls made" },
                { key: "answered", name: "Answered" },
              ]}
              empty="No calls in this time."
            />
            <TrendPanel title={`New leads ${each}`} data={time} series={[{ key: "leads", name: "New leads" }]} empty="No new leads in this time." />
          </Box>
        </Stack>
      )}
    </Box>
  );
}
