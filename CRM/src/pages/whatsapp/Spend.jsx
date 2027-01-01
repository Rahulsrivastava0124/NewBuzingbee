import { useEffect, useState } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import { IndianRupee } from "lucide-react";
import DataTable from "../../components/DataTable";
import { TrendPanel } from "../../components/charts";
import { LoadingState, TableToolbar } from "../../components/common";
import { crmAPI } from "../../services/api";
import { fmtDate } from "../../utils/format";
import { count } from "../../utils/plan";
import { filterSelect } from "../crm/filters";

const money = (n) => `₹${n.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
const number = (key, label) => ({ key, label, align: "right", value: (d) => d[key] });
const columns = [
  { key: "day", label: "Date", mobile: "title", value: (d) => d.day, render: (d) => fmtDate(d.day) },
  number("sent", "Messages sent"),
  number("charged", "Charged by Meta"),
  { ...number("campaigns", "On campaigns"), render: (d) => money(d.campaigns) },
  { ...number("spent", "Amount"), render: (d) => money(d.spent) },
];

// this month and the five before it
const months = () => {
  const now = new Date();
  return Object.fromEntries(
    Array.from({ length: 6 }, (_, i) => {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      return [`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`, d.toLocaleDateString("en-IN", { month: "long", year: "numeric" })];
    }),
  );
};

// What WhatsApp messages cost, day by day
export default function Spend() {
  const [options] = useState(months);
  const [month, setMonth] = useState(Object.keys(options)[0]);
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => {
    let old = false; // another month was picked meanwhile
    crmAPI.whatsappSpend(month).then(
      (d) => !old && (setData(d), setError("")),
      (e) => !old && setError(e.message),
    );
    return () => {
      old = true;
    };
  }, [month]);

  if (!data) return error ? <Alert severity="error">{error}</Alert> : <LoadingState />;
  const { total } = data;
  const hint = [
    `${money(total.spent)} for ${count(total.charged, "charged message")}, ${count(total.sent, "message")} sent.`,
    total.unpriced > 0 && `${total.unpriced} to other countries not counted.`,
    "About what Meta bills, with GST.",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <Stack spacing={1.5} sx={{ opacity: data.month === month ? 1 : 0.5, transition: "opacity .15s" }}>
      {error && <Alert severity="error">{error}</Alert>}
      <DataTable
        rows={[...data.days].reverse()}
        columns={columns}
        getRowId={(d) => d.day}
        countLabel="days"
        toolbar={
          <TableToolbar title="WhatsApp spend" hint={hint}>
            {filterSelect("Month", month, setMonth, options, 180, null)}
          </TableToolbar>
        }
        empty={{ icon: <IndianRupee />, title: "No messages in this month", text: "Messages you send on WhatsApp show here, with what they cost." }}
      />
      {data.days.length > 0 && (
        <Box>
          <TrendPanel title="Amount each day" data={data.days.map((d) => ({ ...d, label: fmtDate(d.day) }))} series={[{ key: "spent", name: "Amount" }]} format={money} empty="Nothing was charged in this month." />
        </Box>
      )}
    </Stack>
  );
}
