import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Stack from "@mui/material/Stack";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import { ArrowLeft, CheckCheck, CircleAlert, Download, Eye, Reply, Users } from "lucide-react";
import DataTable from "../../components/DataTable";
import { LoadingState, SearchField, SummaryCard, SummaryRow } from "../../components/common";
import { crmAPI } from "../../services/api";
import { downloadCsv } from "../../services/csv";
import { useKeepFresh } from "../../services/useKeepFresh";
import useMay from "../../utils/useMay";
import { filterSelect, ICON_BUTTON } from "../crm/filters";
import { fmtDateTime, prettyPhone } from "../crm/labels";
import { rateOf, STATE, STATUS } from "./words";

const SHOWN = { waiting: "Waiting", sent: "Sent", delivered: "Delivered", read: "Read", replied: "Replied", stop: "Wrote STOP", failed: "Failed", skipped: "Left out" };
const isIn = (p, key) => (key === "replied" ? Boolean(p.answer) : key === "stop" ? p.answer === "stop" : key === "waiting" ? ["waiting", "sending"].includes(p.state) : p.state === key);
const ANSWER = { reply: "Replied", stop: "Wrote STOP" };

// One campaign: what became of each message
export default function CampaignReport() {
  const { id } = useParams();
  const navigate = useNavigate();
  const may = useMay();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [show, setShow] = useState("");
  const [search, setSearch] = useState("");
  const load = useCallback(() => crmAPI.campaign(id).then((d) => (setData(d), setError("")), (e) => setError(e.message)), [id]);
  useEffect(() => {
    load();
  }, [load]);
  useKeepFresh(load, 15000);

  const people = data?.people;
  const rows = useMemo(() => {
    const words = search.trim().toLowerCase();
    const digits = words.replace(/\D/g, "");
    return (people || []).filter((p) => (!show || isIn(p, show)) && (!words || p.name.toLowerCase().includes(words) || (digits && p.phone.includes(digits))));
  }, [people, show, search]);

  if (error && !data) return <Alert severity="error">{error}</Alert>;
  if (!data) return <LoadingState text="Loading the report..." />;
  const { campaign: c } = data;
  const n = c.counts;
  const gone = n.people - n.waiting;
  const of = (part) => (gone ? `${Math.round((part / gone) * 100)}% of those sent` : null);

  const columns = [
    { key: "name", label: "Name", mobile: "title", value: (p) => p.name, render: (p) => <Typography component="span" sx={{ fontSize: 14, fontWeight: 600 }}>{p.name}</Typography> },
    { key: "phone", label: "Number", mobile: "subtitle", value: (p) => p.phone, render: (p) => prettyPhone(p.phone) },
    {
      key: "state",
      label: "Message",
      value: (p) => STATE[p.state].label,
      render: (p) => (
        <Box>
          <Chip size="small" {...STATE[p.state]} />
          {p.error && <Typography color={p.state === "failed" ? "error" : "text.secondary"} sx={{ mt: 0.5, fontSize: 13 }}>{p.error}</Typography>}
        </Box>
      ),
    },
    { key: "answer", label: "Answer", value: (p) => ANSWER[p.answer] || null, render: (p) => (p.answer ? <Chip size="small" label={ANSWER[p.answer]} color={p.answer === "stop" ? "error" : "primary"} /> : "—") },
  ];
  const exportRows = () =>
    downloadCsv(`${c.name.replace(/[^\p{L}\p{N}]+/gu, "-")}.csv`, [["Name", "Number", "Message", "Why", "Answer"], ...rows.map((p) => [p.name, prettyPhone(p.phone), STATE[p.state].label, p.error, ANSWER[p.answer] || ""])]);

  return (
    <Box>
      <Stack direction="row" sx={{ flexWrap: "wrap", alignItems: "center", gap: 1.5, mb: 1.5 }}>
        <Button variant="outlined" aria-label="Back to campaigns" title="Back to campaigns" onClick={() => navigate("/dashboard/campaigns")} sx={ICON_BUTTON}>
          <ArrowLeft size={18} />
        </Button>
        <Typography sx={{ fontSize: 16, fontWeight: 600, overflowWrap: "anywhere" }}>{c.name}</Typography>
        <Chip size="small" {...STATUS[c.status]} />
        <Typography color="text.secondary" sx={{ fontSize: 14 }}>
          {[c.template?.name, c.sendAt && fmtDateTime(c.sendAt), c.byName && `by ${c.byName}`].filter(Boolean).join(", ")}
        </Typography>
      </Stack>
      {c.problem && <Alert severity="error" sx={{ mb: 1.5 }}>{`It stopped. ${c.problem}`}</Alert>}
      {/* five cards: one row on a computer, and no hole after the last one on a phone */}
      <SummaryRow sx={{ gridTemplateColumns: { xs: "repeat(2, minmax(0, 1fr))", md: "repeat(5, minmax(0, 1fr))" }, "& > :last-child": { gridColumn: { xs: "span 2", md: "auto" } } }}>
        <SummaryCard tone="blue" icon={<Users />} label="Recipients" value={n.people.toLocaleString("en-IN")} sub={n.waiting ? `${n.waiting} waiting` : n.skipped ? `${n.skipped} left out` : null} />
        <SummaryCard tone="green" icon={<CheckCheck />} label="Delivered" value={n.delivered.toLocaleString("en-IN")} sub={rateOf(n) === null ? null : of(n.delivered)} />
        <SummaryCard tone="violet" icon={<Eye />} label="Read" value={n.read.toLocaleString("en-IN")} sub={of(n.read)} />
        <SummaryCard tone="amber" icon={<Reply />} label="Replied" value={n.replied.toLocaleString("en-IN")} sub={n.stops ? `${n.stops} wrote STOP` : of(n.replied)} />
        <SummaryCard tone="red" icon={<CircleAlert />} label="Failed" value={n.failed.toLocaleString("en-IN")} sub={of(n.failed)} />
      </SummaryRow>
      <DataTable
        rows={rows}
        columns={columns}
        getRowId={(p) => p.id}
        countLabel="people"
        onRowClick={may("leads.read") ? (p) => navigate(`/dashboard/crm/leads/${p.lead}`) : undefined}
        toolbar={
          <Stack direction="row" sx={{ flexWrap: "wrap", alignItems: "center", gap: 1.5 }}>
            {filterSelect("Show", show, setShow, SHOWN, 150, "Everyone")}
            <SearchField value={search} onChange={setSearch} placeholder="Search name or number" sx={{ flex: "1 1 200px", maxWidth: { sm: 320 } }} />
            <Tooltip title="Export">
              <span style={{ marginLeft: "auto" }}>
                <Button variant="outlined" aria-label="Export" onClick={exportRows} disabled={!rows.length} sx={ICON_BUTTON}>
                  <Download size={18} />
                </Button>
              </span>
            </Tooltip>
          </Stack>
        }
        empty={{ icon: <Users />, title: people.length ? "Nobody here" : "Nobody yet", text: people.length ? "Change the filter to see others." : "People show here once it starts." }}
      />
    </Box>
  );
}
