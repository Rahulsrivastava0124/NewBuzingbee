import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Paper from "@mui/material/Paper";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableFooter from "@mui/material/TableFooter";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import Typography from "@mui/material/Typography";
import { ArrowLeft, BookOpen, CalendarClock, CircleAlert, FilePlus, IndianRupee, Pencil, Printer, ReceiptText } from "lucide-react";
import Link from "@mui/material/Link";
import { financeAPI } from "../../services/api";
import { EmptyState, LoadingState, PageHeader, SummaryCard, SummaryRow, stackOnPhone } from "../../components/common";
import DataTable from "../../components/DataTable";
import { StatusBadge } from "./shared";
import { billingText, dueLabel, fmtDate, isRepeat, methodLabel, money } from "./format";
import useMay from "../../utils/useMay";

// money still owed on an invoice
const balanceOf = (inv) => Math.max(Math.round(((inv.total || 0) - (inv.amountPaid || 0)) * 100) / 100, 0);

// "Monthly · 2 of 12" for an invoice with repeating services, "One-time" otherwise
const repeatText = (inv) => {
  const repeating = (inv.items || []).filter((it) => isRepeat(it.billing));
  return repeating.length ? [...new Set(repeating.map(billingText))].join(", ") : "One-time";
};

// When this invoice's monthly / yearly services are billed next, if still running
const nextBillOf = (inv) => {
  const dates = (inv.items || []).filter((it) => it.nextBillAt).map((it) => new Date(it.nextBillAt));
  return dates.length ? new Date(Math.min(...dates)) : null;
};

export default function ClientLedger() {
  const may = useMay();
  const { id } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [invoices, setInvoices] = useState(null);
  const [error, setError] = useState("");

  const load = useCallback(() => {
    financeAPI.clients
      .ledger(id)
      .then(setData)
      .catch((e) => setError(e.message));
    // every invoice for this client (drafts, paid and cancelled too), with its services
    financeAPI.invoices
      .getAll({ client: id, limit: 200 })
      .then((d) => setInvoices(d.invoices || []))
      .catch(() => setInvoices([]));
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  if (error) return <Alert severity="error">{error}</Alert>;
  if (!data) return <LoadingState text="Loading client ledger..." />;

  const { client, totals, nextDue, entries } = data;
  const openInvoice = (invoiceId) =>
    navigate(`/dashboard/finance/invoices/${invoiceId}`);

  return (
    <Box>
      <PageHeader
        title={client.name}
        actions={
          <>
            <Button
              className="no-print"
              color="inherit"
              startIcon={<ArrowLeft />}
              onClick={() => navigate("/dashboard/finance/clients")}
            >
              Clients
            </Button>
            <Button
              className="no-print"
              variant="outlined"
              startIcon={<Printer />}
              onClick={() => window.print()}
            >
              Print
            </Button>
            {may(client.personal ? "personalClients.update" : "companyClients.update") && (
              <Button
                className="no-print"
                variant="outlined"
                startIcon={<Pencil />}
                onClick={() => navigate(`/dashboard/finance/clients/${client._id}/edit`)}
              >
                Edit
              </Button>
            )}
            {may("invoices.create") && (
              <Button
                className="no-print"
                variant="contained"
                startIcon={<FilePlus />}
                onClick={() => navigate(`/dashboard/finance/invoices/new?client=${client._id}`)}
              >
                New invoice
              </Button>
            )}
          </>
        }
      />

      <SummaryRow>
        <SummaryCard tone="violet" icon={<ReceiptText />} label="Invoiced" value={money(totals.invoiced)} sub={`${totals.invoiceCount} invoices`} />
        <SummaryCard tone="green" icon={<IndianRupee />} label="Received" value={money(totals.paid)} />
        <SummaryCard
          label="Balance due"
          value={money(totals.balance)}
          tone={totals.balance > 0 ? "red" : "green"}
          icon={<CircleAlert />}
          sub={totals.overdueAmount > 0 ? `${money(totals.overdueAmount)} overdue` : undefined}
        />
        <SummaryCard
          label="Next due"
          value={nextDue ? fmtDate(nextDue.dueDate) : "Nothing due"}
          tone={nextDue?.overdue ? "red" : "amber"}
          icon={<CalendarClock />}
          sub={
            nextDue
              ? `${dueLabel(nextDue.dueDate)} · ${money(nextDue.amount)}`
              : "All invoices are settled"
          }
        />
      </SummaryRow>

      <Box className="no-print" sx={{ mb: 3 }}>
        <DataTable
          loading={!invoices}
          columns={[
            {
              key: "number",
              label: "Invoice",
              mobile: "title",
              value: (inv) => inv.number,
              render: (inv) => (
                <Box component="span" sx={{ fontWeight: 600, color: "secondary.main" }}>
                  {inv.number}
                </Box>
              ),
            },
            {
              key: "services",
              label: "Services",
              value: (inv) => (inv.items || []).map((it) => it.description).join(", "),
              render: (inv) => (
                <Typography variant="body2" sx={{ maxWidth: 320, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} title={(inv.items || []).map((it) => it.description).join(", ")}>
                  {(inv.items || []).map((it) => it.description).join(", ") || "—"}
                </Typography>
              ),
            },
            {
              key: "billing",
              label: "Billing",
              // which period of a monthly / yearly service this invoice is
              value: (inv) => repeatText(inv),
            },
            {
              key: "nextBill",
              label: "Next invoice",
              value: (inv) => nextBillOf(inv)?.getTime() ?? null,
              render: (inv) => (nextBillOf(inv) && inv.status !== "cancelled" ? fmtDate(nextBillOf(inv)) : "—"),
            },
            { key: "issueDate", label: "Issued", value: (inv) => new Date(inv.issueDate).getTime(), render: (inv) => fmtDate(inv.issueDate) },
            { key: "dueDate", label: "Due", value: (inv) => new Date(inv.dueDate).getTime(), render: (inv) => fmtDate(inv.dueDate) },
            { key: "status", label: "Status", value: (inv) => inv.status, render: (inv) => <StatusBadge status={inv.status} /> },
            { key: "total", label: "Total", align: "right", value: (inv) => inv.total, render: (inv) => money(inv.total) },
            {
              key: "balance",
              label: "Balance",
              align: "right",
              value: (inv) => balanceOf(inv),
              render: (inv) => (
                <Box component="span" sx={{ fontWeight: 600, color: balanceOf(inv) > 0 && inv.status !== "cancelled" ? "error.main" : "success.main" }}>
                  {money(inv.status === "cancelled" ? 0 : balanceOf(inv))}
                </Box>
              ),
            },
          ]}
          rows={invoices || []}
          minWidth={1120}
          countLabel="invoices"
          onRowClick={(inv) => openInvoice(inv._id)}
          toolbar={<Typography sx={{ fontWeight: 600, fontSize: 17, px: 1 }}>Invoices</Typography>}
          empty={{ icon: <ReceiptText />, title: "No invoices yet", text: "Use New invoice to bill this client." }}
        />
      </Box>

      {entries.length === 0 ? (
        <EmptyState icon={<BookOpen size={28} />}>
          No invoices have been sent to this client yet. The ledger fills in as
          soon as an invoice is marked sent.
        </EmptyState>
      ) : (
        <TableContainer component={Paper}>
          <Typography variant="h6" sx={{ p: 2.5, pb: 1 }}>
            Statement of account
          </Typography>
          <Table size="small" sx={[{ minWidth: 1040 }, stackOnPhone]}>
            <TableHead>
              <TableRow>
                <TableCell>Date</TableCell>
                <TableCell>Particulars</TableCell>
                <TableCell>Due date</TableCell>
                <TableCell>Method</TableCell>
                <TableCell>Payment ref</TableCell>
                <TableCell>Invoice</TableCell>
                <TableCell align="right">Debit</TableCell>
                <TableCell align="right">Credit</TableCell>
                <TableCell align="right">Balance</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {entries.map((e, i) => (
                <TableRow key={`${e.type}-${e.paymentId || e.invoiceId}-${i}`} hover>
                  <TableCell data-primary sx={{ whiteSpace: "nowrap" }}>{fmtDate(e.date)}</TableCell>
                  <TableCell data-label="Particulars">{e.description}</TableCell>
                  <TableCell data-label="Due date" sx={{ whiteSpace: "nowrap" }}>
                    {e.type === "invoice" && e.dueDate ? fmtDate(e.dueDate) : "—"}
                  </TableCell>
                  <TableCell data-label="Method">{e.type === "payment" ? methodLabel(e.method) : "—"}</TableCell>
                  <TableCell data-label="Payment ref">{(e.type === "payment" && e.reference) || "—"}</TableCell>
                  <TableCell data-label="Invoice">
                    <Link
                      component="button"
                      underline="hover"
                      onClick={() => openInvoice(e.invoiceId)}
                    >
                      {e.ref}
                    </Link>
                  </TableCell>
                  <TableCell data-label="Debit" align="right">{e.debit ? money(e.debit) : "—"}</TableCell>
                  <TableCell
                    data-label="Credit"
                    align="right"
                    sx={e.credit ? { color: "success.main", fontWeight: 600 } : undefined}
                  >
                    {e.credit ? money(e.credit) : "—"}
                  </TableCell>
                  <TableCell data-label="Balance" align="right" sx={{ fontWeight: 600 }}>
                    {money(e.balance)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
            <TableFooter>
              <TableRow>
                <TableCell data-primary colSpan={6} sx={{ fontWeight: 600 }}>
                  Totals
                </TableCell>
                <TableCell data-label="Debit" align="right" sx={{ fontWeight: 600 }}>
                  {money(totals.invoiced)}
                </TableCell>
                <TableCell data-label="Credit" align="right" sx={{ fontWeight: 600, color: "success.main" }}>
                  {money(totals.paid)}
                </TableCell>
                <TableCell data-label="Balance" align="right" sx={{ fontWeight: 600 }}>
                  {money(totals.balance)}
                </TableCell>
              </TableRow>
            </TableFooter>
          </Table>
        </TableContainer>
      )}

    </Box>
  );
}
