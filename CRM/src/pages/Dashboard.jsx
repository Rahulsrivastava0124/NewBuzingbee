import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { CalendarClock, UserPlus } from "lucide-react";
import { crmAPI } from "../services/api";
import DataTable from "../components/DataTable";
import { LoadingState, TableToolbar } from "../components/common";
import { BarPanel } from "../components/charts";
import { fmtDate } from "../utils/format";
import { rupees } from "../utils/plan";

const LEADS = "/dashboard/crm/leads";

function Stat({ label, value, note, onClick }) {
  return (
    <ButtonBase
      onClick={onClick}
      disabled={!onClick}
      sx={{ display: "block", textAlign: "left", p: 2, border: 1, borderColor: "divider", borderRadius: 1.5, bgcolor: "background.paper" }}
    >
      <Typography color="text.secondary" sx={{ fontSize: 14 }}>
        {label}
      </Typography>
      <Typography sx={{ fontSize: 28, fontWeight: 500, lineHeight: 1.3 }}>{value.toLocaleString("en-IN")}</Typography>
      <Typography color="text.secondary" noWrap sx={{ fontSize: 13, minHeight: 20 }}>
        {note}
      </Typography>
    </ButtonBase>
  );
}

const Title = ({ children }) => <TableToolbar title={children} />;

// The first page: today, from their own leads and calls
export default function Dashboard() {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => {
    let live = true;
    crmAPI
      .dashboard()
      .then((d) => live && setData(d))
      .catch((e) => live && setError(e.message));
    return () => {
      live = false;
    };
  }, []);

  if (!data) return error ? <Alert severity="error">{error}</Alert> : <LoadingState />;
  const open = (l) => navigate(`${LEADS}/${l.id}`);
  const due = () => navigate(`${LEADS}?stage=all&view=today`);
  const who = [
    { key: "name", label: "Name", mobile: "title", value: (l) => l.name },
    { key: "phone", label: "Phone", value: (l) => l.phone || "" },
  ];
  const list = (title, rows, last, empty) => (
    <DataTable
      toolbar={<Title>{title}</Title>}
      rows={rows}
      getRowId={(l) => l.id}
      onRowClick={open}
      minWidth={0}
      countLabel="leads"
      columns={[{ key: "leadId", label: "Lead ID", value: (l) => l.leadId || "" }, ...who, ...last]}
      empty={empty}
    />
  );
  return (
    <Stack spacing={1.5}>
      <Box sx={{ display: "grid", gap: 1.5, gridTemplateColumns: { xs: "repeat(2, minmax(0, 1fr))", lg: "repeat(5, minmax(0, 1fr))" }, "& > :last-child": { gridColumn: { xs: "span 2", lg: "auto" } } }}>
        <Stat label="New leads today" value={data.newToday} onClick={() => navigate(`${LEADS}?stage=all`)} />
        <Stat label="Follow-ups today" value={data.dueToday} onClick={due} />
        <Stat label="Late follow-ups" value={data.late} onClick={due} />
        <Stat label="Calls today" value={data.calls} note={data.calls ? `${data.answered} answered` : ""} />
        <Stat label="Won this month" value={data.won} note={data.wonValue ? rupees(data.wonValue) : ""} />
      </Box>
      <Box sx={{ display: "grid", gap: 1.5, alignItems: "start", gridTemplateColumns: { xs: "minmax(0, 1fr)", lg: "repeat(2, minmax(0, 1fr))" } }}>
        {list(
          "Calls to make",
          data.toCall,
          [{ key: "due", label: "Due", value: (l) => l.due, render: (l) => fmtDate(l.due) }],
          { icon: <CalendarClock />, title: "Nothing due today", text: "Follow-ups for today show here." },
        )}
        {list(
          "Newest leads",
          data.latest,
          [{ key: "source", label: "Source", value: (l) => l.source }],
          { icon: <UserPlus />, title: "No leads yet", text: "New leads show here." },
        )}
      </Box>
      <BarPanel
        title="Open leads by stage"
        rows={data.stages}
        empty="No open leads."
      />
    </Stack>
  );
}
