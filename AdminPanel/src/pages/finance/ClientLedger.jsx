import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Grid from "@mui/material/Grid";
import Link from "@mui/material/Link";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableFooter from "@mui/material/TableFooter";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import Typography from "@mui/material/Typography";
import { ArrowLeft, BookOpen, FilePlus, Pencil, Printer } from "lucide-react";
import { financeAPI } from "../../services/api";
import ClientDocuments from "./ClientDocuments";
import { EmptyState, LoadingState, PageHeader, stackOnPhone } from "../../components/common";
import { dueLabel, fmtDate, methodLabel, money } from "./format";

function Stat({ label, value, sub, color }) {
  return (
    <Paper sx={{ p: { xs: 2, sm: 2.5 }, height: "100%" }}>
      <Typography
        variant="caption"
        color="text.secondary"
        sx={{ fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.07em" }}
      >
        {label}
      </Typography>
      <Typography variant="h5" sx={{ mt: 0.5, color: color || "text.primary", fontSize: { xs: 18, sm: 24 }, overflowWrap: "anywhere" }}>
        {value}
      </Typography>
      {sub && (
        <Typography variant="body2" color="text.secondary">
          {sub}
        </Typography>
      )}
    </Paper>
  );
}

export default function ClientLedger() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  const load = useCallback(() => {
    financeAPI.clients
      .ledger(id)
      .then(setData)
      .catch((e) => setError(e.message));
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  if (error) return <Alert severity="error">{error}</Alert>;
  if (!data) return <LoadingState text="Loading client ledger..." />;

  const { client, totals, nextDue, openInvoices, entries } = data;
  const billing = [
    ["Billing name", client.billingName || client.company],
    ["Contact", [client.name, client.designation].filter(Boolean).join(", ")],
    ["Address", [client.address, [client.city, client.state, client.pincode].filter(Boolean).join(", ")].filter(Boolean).join(", ")],
    ["GSTIN", client.gstin],
    ["PAN", client.pan],
    ["Website", client.website],
  ].filter(([, v]) => v);
  const openInvoice = (invoiceId) =>
    navigate(`/dashboard/finance/invoices/${invoiceId}`);

  return (
    <Box>
      <PageHeader
        title={client.name}
        subtitle={
          [
            client.company,
            client.email,
            client.phone,
            client.managedBy ? `Managed by ${client.managedBy.username}` : "",
            client.personal ? "Personal" : "",
          ]
            .filter(Boolean)
            .join(" · ") || "Client ledger"
        }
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
            {/* the server only shows clients you may edit */}
            <Button
              className="no-print"
              variant="outlined"
              startIcon={<Pencil />}
              onClick={() => navigate(`/dashboard/finance/clients/${client._id}/edit`)}
            >
              Edit
            </Button>
            <Button
              className="no-print"
              variant="contained"
              startIcon={<FilePlus />}
              onClick={() => navigate(`/dashboard/finance/invoices/new?client=${client._id}`)}
            >
              New invoice
            </Button>
          </>
        }
      />

      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid size={{ xs: 6, md: 3 }}>
          <Stat label="Invoiced" value={money(totals.invoiced)} sub={`${totals.invoiceCount} invoices`} />
        </Grid>
        <Grid size={{ xs: 6, md: 3 }}>
          <Stat label="Received" value={money(totals.paid)} color="success.main" />
        </Grid>
        <Grid size={{ xs: 6, md: 3 }}>
          <Stat
            label="Balance due"
            value={money(totals.balance)}
            color={totals.balance > 0 ? "error.main" : undefined}
            sub={totals.overdueAmount > 0 ? `${money(totals.overdueAmount)} overdue` : undefined}
          />
        </Grid>
        <Grid size={{ xs: 6, md: 3 }}>
          <Stat
            label="Next due"
            value={nextDue ? fmtDate(nextDue.dueDate) : "Nothing due"}
            color={nextDue?.overdue ? "error.main" : undefined}
            sub={
              nextDue
                ? `${dueLabel(nextDue.dueDate)} · ${money(nextDue.amount)}`
                : "All invoices are settled"
            }
          />
        </Grid>
      </Grid>

      <Grid container spacing={2} className="no-print" sx={{ mb: 3 }}>
        <Grid size={{ xs: 12, md: 4 }}>
          <Paper sx={{ p: 2.5, height: "100%" }}>
            <Typography variant="h6" sx={{ mb: 1.5 }}>
              Billing details
            </Typography>
            {billing.length ? (
              billing.map(([label, value]) => (
                <Box key={label} sx={{ mb: 1.25 }}>
                  <Typography variant="caption" color="text.secondary">
                    {label}
                  </Typography>
                  <Typography sx={{ fontSize: 14, whiteSpace: "pre-line", overflowWrap: "anywhere" }}>{value}</Typography>
                </Box>
              ))
            ) : (
              <Typography variant="body2" color="text.secondary">
                No billing details yet. Use Edit to add the billing name, address and GSTIN.
              </Typography>
            )}
          </Paper>
        </Grid>
        <Grid size={{ xs: 12, md: 8 }}>
          <Paper sx={{ p: 2.5, height: "100%" }}>
            <Typography variant="h6" sx={{ mb: 1.5 }}>
              Agreement & documents
            </Typography>
            <ClientDocuments
              clientId={client._id}
              documents={client.documents || []}
              onDocuments={(documents) => setData((d) => ({ ...d, client: { ...d.client, documents } }))}
            />
          </Paper>
        </Grid>
      </Grid>

      {openInvoices.length > 0 && (
        <Paper className="no-print" sx={{ mb: 3 }}>
          <Typography variant="h6" sx={{ p: 2.5, pb: 1 }}>
            Open invoices
          </Typography>
          <TableContainer>
            <Table size="small" sx={stackOnPhone}>
              <TableHead>
                <TableRow>
                  <TableCell>Invoice</TableCell>
                  <TableCell>Due date</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell align="right">Total</TableCell>
                  <TableCell align="right">Balance</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {openInvoices.map((inv) => (
                  <TableRow key={inv._id} hover>
                    <TableCell data-primary>
                      <Link
                        component="button"
                        underline="hover"
                        sx={{ fontWeight: 600 }}
                        onClick={() => openInvoice(inv._id)}
                      >
                        {inv.number}
                      </Link>
                    </TableCell>
                    <TableCell data-label="Due date">{fmtDate(inv.dueDate)}</TableCell>
                    <TableCell data-label="Status">
                      <Chip
                        size="small"
                        color={inv.overdue ? "error" : "info"}
                        label={dueLabel(inv.dueDate)}
                      />
                    </TableCell>
                    <TableCell data-label="Total" align="right">{money(inv.total)}</TableCell>
                    <TableCell data-label="Balance" align="right" sx={{ fontWeight: 600 }}>
                      {money(inv.balance)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Paper>
      )}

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
          <Table size="small" sx={[{ minWidth: 760 }, stackOnPhone]}>
            <TableHead>
              <TableRow>
                <TableCell>Date</TableCell>
                <TableCell>Particulars</TableCell>
                <TableCell>Reference</TableCell>
                <TableCell align="right">Debit</TableCell>
                <TableCell align="right">Credit</TableCell>
                <TableCell align="right">Balance</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {entries.map((e, i) => (
                <TableRow key={`${e.type}-${e.paymentId || e.invoiceId}-${i}`} hover>
                  <TableCell data-primary sx={{ whiteSpace: "nowrap" }}>{fmtDate(e.date)}</TableCell>
                  <TableCell data-label="Particulars">
                    <Box>
                    {e.description}
                    {e.type === "invoice" && e.dueDate && (
                      <Typography variant="caption" color="text.secondary" component="div">
                        Due {fmtDate(e.dueDate)}
                      </Typography>
                    )}
                    {e.type === "payment" && (
                      <Typography variant="caption" color="text.secondary" component="div">
                        {methodLabel(e.method)}
                        {e.reference ? ` · ${e.reference}` : ""}
                      </Typography>
                    )}
                    </Box>
                  </TableCell>
                  <TableCell data-label="Reference">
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
                <TableCell data-primary colSpan={3} sx={{ fontWeight: 600 }}>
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
