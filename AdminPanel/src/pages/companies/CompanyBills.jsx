import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import Typography from "@mui/material/Typography";
import { ReceiptText } from "lucide-react";
import { companyAPI } from "../../services/api";
import DataTable from "../../components/DataTable";
import { useFeedback } from "../../components/Feedback";
import { LoadingState, TableToolbar } from "../../components/common";
import { fmtDate } from "../finance/format";
import { MarkPaid, Page, Paid } from "./parts";
import { count, rupees } from "./plan";

// Every company's bills in one place
export default function CompanyBills() {
  const navigate = useNavigate();
  const { notify } = useFeedback();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [show, setShow] = useState("unpaid");
  const [paying, setPaying] = useState(null);
  const load = useCallback(() => companyAPI.list().then(setData, (e) => setError(e.message)), []);
  useEffect(() => {
    load();
  }, [load]);

  if (error) return <Alert severity="error">{error}</Alert>;
  if (!data) return <LoadingState text="Loading bills..." />;
  const companyOf = (b) => data.companies.find((c) => c.id === b.company) || { name: "" };
  const nameOf = (b) => companyOf(b).name;
  const unpaid = data.bills.filter((b) => !b.paidOn);
  const owed = unpaid.reduce((s, b) => s + b.total, 0);

  return (
    <Page>
      <DataTable
        rows={show === "all" ? data.bills : unpaid}
        getRowId={(b) => b.id}
        onRowClick={(b) => navigate(`/dashboard/companies/${b.company}`)}
        countLabel="bills"
        toolbar={
          <TableToolbar>
            <ToggleButtonGroup exclusive value={show} onChange={(_, v) => v && setShow(v)} aria-label="Which bills">
              <ToggleButton value="unpaid">Not paid</ToggleButton>
              <ToggleButton value="all">All</ToggleButton>
            </ToggleButtonGroup>
            <Typography color="textSecondary">{unpaid.length ? `${rupees(owed)} to come in from ${count(unpaid.length, "bill")}` : "Everything is paid"}</Typography>
          </TableToolbar>
        }
        columns={[
          { key: "number", label: "Invoice", value: (b) => b.number },
          { key: "company", label: "Client", mobile: "title", value: nameOf, render: (b) => <Typography sx={{ fontWeight: 600 }}>{nameOf(b)}</Typography> },
          { key: "for", label: "For", value: (b) => b.lines.filter((l) => l.amount > 0).map((l) => l.label).join(" + ") },
          { key: "createdAt", label: "Made on", value: (b) => b.createdAt, render: (b) => fmtDate(b.createdAt) },
          { key: "total", label: "Total", align: "right", value: (b) => b.total, render: (b) => <strong>{rupees(b.total)}</strong> },
        ]}
        actions={(b) =>
          b.paidOn ? (
            <Paid bill={b} />
          ) : (
            <Button variant="outlined" size="small" onClick={() => setPaying(b)} sx={{ whiteSpace: "nowrap" }}>
              Mark as paid
            </Button>
          )
        }
        empty={{ icon: <ReceiptText />, title: show === "all" ? "No bills yet" : "Nothing to collect", text: show === "all" ? "A bill is made when a client starts a plan." : "Every bill so far is paid." }}
      />
      {paying && (
        <MarkPaid
          bill={paying}
          company={companyOf(paying)}
          onClose={() => setPaying(null)}
          onDone={async () => {
            await load();
            notify("Marked as paid", "success");
          }}
        />
      )}
    </Page>
  );
}
