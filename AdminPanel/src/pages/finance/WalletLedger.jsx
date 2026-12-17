import { useCallback, useEffect, useState } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import DialogActions from "@mui/material/DialogActions";
import Grid from "@mui/material/Grid";
import IconButton from "@mui/material/IconButton";
import MenuItem from "@mui/material/MenuItem";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import { adminAPI, financeAPI } from "../../services/api";
import { useFeedback } from "../../components/Feedback";
import { LoadingState, PageHeader, TableToolbar } from "../../components/common";
import DataTable from "../../components/DataTable";
import { Modal } from "./shared";
import { dateToApi, fmtDate, money, titleCase, toInputDate } from "./format";
import { BookOpen, Plus, Printer, Trash2 } from "lucide-react";
import DateField from "../../components/DateField";

const SOURCES = [
  ["all", "All sources"],
  ["payment", "Invoice payments"],
  ["expense", "Expenses"],
  ["manual", "Manual"],
  ["loan", "Loans"],
  ["loan-repayment", "Loan repayments"],
  ["payout", "Expense wallet payouts"],
];

// Admin/team only see their own expense wallet
const OWN_SOURCES = [
  ["all", "All sources"],
  ["payout", "Paid to you"],
  ["payment", "Personal client payments"],
  ["expense", "Your expenses"],
];

const blank = () => ({
  type: "credit",
  amount: "",
  description: "",
  category: "manual",
  date: toInputDate(),
});

function Stat({ label, value, color }) {
  return (
    <Paper sx={{ p: 2.5 }}>
      <Typography
        variant="caption"
        color="text.secondary"
        sx={{ fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.07em" }}
      >
        {label}
      </Typography>
      <Typography variant="h5" sx={{ color }}>
        {value}
      </Typography>
    </Paper>
  );
}

export default function WalletLedger() {
  const { notify, confirm } = useFeedback();
  // Only the super admin sees and changes the company wallet (server enforces it too)
  const [canEdit, setCanEdit] = useState(false);
  useEffect(() => {
    adminAPI
      .getProfile()
      .then((res) => setCanEdit(res?.admin?.role === "super"))
      .catch(() => {});
  }, []);
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [type, setType] = useState("all");
  const [refType, setRefType] = useState("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  const load = useCallback(async () => {
    try {
      setData(
        await financeAPI.wallet.getLedger({
          type: type === "all" ? "" : type,
          refType,
          from,
          to,
        }),
      );
      setError("");
    } catch (e) {
      setError(e.message);
    }
  }, [type, refType, from, to]);

  useEffect(() => {
    load();
  }, [load]);

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFormError("");
    try {
      await financeAPI.wallet.addEntry({ ...editing, date: dateToApi(editing.date) });
      setEditing(null);
      notify("Ledger entry added", "success");
      await load();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const set = (k) => (e) => setEditing({ ...editing, [k]: e.target.value });

  // Manual entries and expense wallet payouts can be removed here; the rest belong to an invoice, expense or loan
  const removable = (e) => e.refType === "manual" || e.refType === "payout";
  const remove = async (e) => {
    const yes = await confirm({
      title: e.refType === "payout" ? "Remove payout?" : "Delete entry?",
      message:
        e.refType === "payout"
          ? `Remove "${e.description}" (${money(e.amount)})? It also leaves that person's wallet.`
          : `Delete "${e.description}" (${money(e.amount)})?`,
      confirmLabel: "Remove",
    });
    if (!yes) return;
    try {
      const result = await financeAPI.wallet.deleteEntry(e._id);
      notify(result.message || "Entry removed", "success");
      await load();
    } catch (err) {
      notify(err.message, "error");
    }
  };

  if (!data && !error) return <LoadingState text="Loading ledger..." />;
  if (!data) return <Alert severity="error">{error}</Alert>;
  const own = Boolean(data.own);

  return (
    <Box>
      <PageHeader
        title={own ? "My Wallet" : "Wallet & Ledger"}
        actions={
          <>
            <Button
              className="no-print"
              variant="outlined"
              startIcon={<Printer />}
              onClick={() => window.print()}
            >
              Print
            </Button>
            {canEdit && !own && (
              <Button
                className="no-print"
                variant="contained"
                startIcon={<Plus />}
                onClick={() => {
                  setFormError("");
                  setEditing(blank());
                }}
              >
                Manual Entry
              </Button>
            )}
          </>
        }
      />

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid size={{ xs: 12, sm: 4 }}>
          <Stat
            label={own ? "My balance" : "Balance"}
            value={money(data.balance)}
            color={data.balance < 0 ? "error.main" : undefined}
          />
        </Grid>
        <Grid size={{ xs: 6, sm: 4 }}>
          <Stat label={own ? "Received" : "Total credit"} value={money(data.totalCredit)} color="success.main" />
        </Grid>
        <Grid size={{ xs: 6, sm: 4 }}>
          <Stat label={own ? "Spent" : "Total debit"} value={money(data.totalDebit)} color="error.main" />
        </Grid>
      </Grid>

      <DataTable
        columns={[
          {
            key: "date",
            label: "Date",
            value: (e) => new Date(e.date).getTime(),
            render: (e) => fmtDate(e.date),
          },
          {
            key: "description",
            label: "Description",
            mobile: "title",
            value: (e) => `${e.description} ${e.reference || ""}`,
            render: (e) => (
              <>
                {e.description}
                {e.reference && (
                  <Typography component="div" variant="body2" color="text.secondary" sx={{ fontSize: 12.5 }}>
                    Txn no. {e.reference}
                  </Typography>
                )}
              </>
            ),
          },
          {
            key: "category",
            label: "Category",
            mobile: "subtitle",
            value: (e) => titleCase(e.category),
          },
          // Classic ledger: money out and money in each get their own column
          ...[
            ["debit", "Debit", "error.main"],
            ["credit", "Credit", "success.main"],
          ].map(([type, label, color]) => ({
            key: type,
            label,
            align: "right",
            value: (e) => (e.type === type ? e.amount : 0),
            render: (e) =>
              e.type === type ? (
                <Box component="span" sx={{ fontWeight: 600, color }}>
                  {money(e.amount)}
                </Box>
              ) : (
                <Box component="span" sx={{ color: "text.disabled" }}>
                  —
                </Box>
              ),
          })),
          {
            key: "balanceAfter",
            label: "Balance",
            align: "right",
            value: (e) => e.balanceAfter,
            render: (e) => money(e.balanceAfter),
          },
        ]}
        rows={data.entries}
        actions={
          canEdit && !own
            ? (e) =>
                removable(e) && (
                  <Tooltip title={e.refType === "payout" ? "Remove payout" : "Delete entry"}>
                    <IconButton size="small" color="error" aria-label={`Remove ${e.description}`} onClick={() => remove(e)}>
                      <Trash2 size={17} />
                    </IconButton>
                  </Tooltip>
                )
            : undefined
        }
        minWidth={820}
        pageSize={50}
        empty={{
          icon: <BookOpen />,
          title: "No entries",
          text: own
            ? "Money paid to you, your personal clients' payments and your approved expenses show here."
            : "No ledger entries match these filters.",
        }}
        toolbar={
          <TableToolbar>
            <ToggleButtonGroup exclusive size="small" value={type} onChange={(_, v) => v && setType(v)}>
              {["all", "credit", "debit"].map((t) => (
                <ToggleButton key={t} value={t}>
                  {titleCase(t)}
                </ToggleButton>
              ))}
            </ToggleButtonGroup>
            <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5}>
              <TextField
                select
                label="Source"
                value={refType}
                onChange={(e) => setRefType(e.target.value)}
                sx={{ minWidth: 190 }}
              >
                {(own ? OWN_SOURCES : SOURCES).map(([v, l]) => (
                  <MenuItem key={v} value={v}>
                    {l}
                  </MenuItem>
                ))}
              </TextField>
              <DateField
                label="From"
                value={from}
                onChange={(e) => setFrom(e.target.value)}
                sx={{ minWidth: 160 }}
              />
              <DateField
                label="To"
                value={to}
                onChange={(e) => setTo(e.target.value)}
                sx={{ minWidth: 160 }}
              />
            </Stack>
          </TableToolbar>
        }
      />

      {editing && (
        <Modal title="Manual ledger entry" busy={saving} onClose={() => setEditing(null)}>
          <Box component="form" onSubmit={save}>
            <Grid container spacing={2} sx={{ pt: 1 }}>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField select label="Type" value={editing.type} onChange={set("type")}>
                  <MenuItem value="credit">Credit (money in)</MenuItem>
                  <MenuItem value="debit">Debit (money out)</MenuItem>
                </TextField>
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  type="number"
                  label="Amount (₹)"
                  required
                  value={editing.amount}
                  onChange={set("amount")}
                  slotProps={{ htmlInput: { min: 0.01, step: "any" } }}
                />
              </Grid>
              <Grid size={12}>
                <TextField
                  label="Description"
                  required
                  placeholder="Opening balance, owner draw, adjustment…"
                  value={editing.description}
                  onChange={set("description")}
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField label="Category" value={editing.category} onChange={set("category")} />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <DateField
                  label="Date"
                  value={editing.date}
                  onChange={set("date")}
                />
              </Grid>
              {formError && (
                <Grid size={12}>
                  <Alert severity="error">{formError}</Alert>
                </Grid>
              )}
            </Grid>
            <DialogActions sx={{ px: 0, pt: 3, pb: 0 }}>
              <Button color="inherit" disabled={saving} onClick={() => setEditing(null)}>
                Cancel
              </Button>
              <Button type="submit" variant="contained" disabled={saving}>
                {saving ? "Saving..." : "Add entry"}
              </Button>
            </DialogActions>
          </Box>
        </Modal>
      )}
    </Box>
  );
}
