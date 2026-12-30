import { useEffect, useState } from "react";
import Alert from "@mui/material/Alert";
import MenuItem from "@mui/material/MenuItem";
import TextField from "@mui/material/TextField";
import { financeAPI } from "../../services/api";
import { TrendPanel } from "../../components/charts";
import { money } from "./format";

const MONTH_RANGES = [
  [3, "Last 3 months"],
  [6, "Last 6 months"],
  [12, "Last 12 months"],
  [24, "Last 2 years"],
];
// ₹15K, ₹2.5L: short enough for the scale
const short = (v) => (v >= 1e5 ? `₹${+(v / 1e5).toFixed(1)}L` : v >= 1000 ? `₹${+(v / 1000).toFixed(1)}K` : `₹${v}`);

// The dashboard's money card: what came in and went out each month
export default function FinanceOverview() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [months, setMonths] = useState(6);
  const [loading, setLoading] = useState(true);

  // keeps showing the last numbers while a new range loads
  useEffect(() => {
    financeAPI
      .summary(months)
      .then(setData)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [months]);

  if (error) return <Alert severity="error">{error}</Alert>;

  return (
    <TrendPanel
      title="Finance Overview"
      hint="Money in and money out, month by month."
      first="Month"
      data={data?.months.map((m) => ({ ...m, label: m.month }))}
      series={[
        { key: "income", name: "Income" },
        { key: "expense", name: "Expense" },
      ]}
      format={money}
      axis={short}
      empty="No money in or out in this time."
      action={
        <TextField
          select
          value={months}
          onChange={(e) => {
            setLoading(true);
            setMonths(Number(e.target.value));
          }}
          disabled={loading}
          sx={{ width: 158, flexShrink: 0 }}
          slotProps={{ htmlInput: { "aria-label": "Months to show" } }}
        >
          {MONTH_RANGES.map(([value, label]) => (
            <MenuItem key={value} value={value}>
              {label}
            </MenuItem>
          ))}
        </TextField>
      }
    />
  );
}
