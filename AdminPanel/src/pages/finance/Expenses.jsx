import { useCallback, useEffect, useRef, useState } from "react";
import { useOutletContext } from "react-router-dom";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import DialogActions from "@mui/material/DialogActions";
import Grid from "@mui/material/Grid";
import IconButton from "@mui/material/IconButton";
import MenuItem from "@mui/material/MenuItem";
import Paper from "@mui/material/Paper";
import TextField from "@mui/material/TextField";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import { financeAPI } from "../../services/api";
import { useFeedback } from "../../components/Feedback";
import { LoadingState, PageHeader, SearchField, SummaryCard, TableToolbar } from "../../components/common";
import DataTable from "../../components/DataTable";
import { Modal, StatusBadge } from "./shared";
import {
  EXPENSE_CATEGORIES,
  PAYMENT_METHODS,
  dateToApi,
  fmtDate,
  money,
  titleCase,
  toInputDate,
} from "./format";
import { Building2, Check, CircleAlert, FileText, IndianRupee, Paperclip, Pencil, Plus, Receipt, StickyNote, Upload, Wallet, X } from "lucide-react";
import DateField from "../../components/DateField";

// Same limits as the server (Backend/middleware/uploadMiddleware.js)
const INVOICE_TYPES = ["application/pdf", "image/png", "image/jpeg", "image/webp"];
const INVOICE_MAX_MB = 8;
// value of the "Custom category…" choice; the typed name replaces it on save
const CUSTOM = "__custom__";
const fileSize = (bytes) =>
  bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;

const blank = () => ({
  title: "",
  category: "other",
  amount: "",
  vendor: "",
  method: "bank-transfer",
  spentAt: toInputDate(),
  note: "",
});

// Admin/team: their own expense wallet. Balance < 0 means the company owes them.
// Super admin: totals for the list as filtered. Due = what team members spent from their own
// pocket and haven't been paid back yet (their wallet balance below zero); paid = the rest.
function TotalCards({ rows, wallets, spentBy }) {
  const approved = rows.filter((x) => !["pending", "rejected", "cancelled"].includes(x.status || "approved"));
  const total = approved.reduce((sum, x) => sum + (Number(x.amount) || 0), 0);
  const owedTo = spentBy === "company" ? [] : wallets.filter((w) => spentBy === "all" || String(w.adminId) === String(spentBy));
  const due = owedTo.reduce((sum, w) => sum + Math.max(0, -(w.balance || 0)), 0);
  return (
    <Box
      sx={{
        display: "grid",
        gap: 2,
        mb: 2.5,
        gridTemplateColumns: { xs: "repeat(2, minmax(0, 1fr))", sm: "repeat(auto-fill, minmax(240px, 340px))" },
      }}
    >
      <SummaryCard tone="blue" label="Total expense" value={money(total)} icon={<Receipt />} />
      <SummaryCard tone="green" label="Total paid" value={money(Math.max(0, total - due))} icon={<IndianRupee />} />
      <SummaryCard tone={due > 0 ? "amber" : "green"} label="Total due" value={money(due)} icon={<CircleAlert />} />
    </Box>
  );
}

function WalletCards({ wallet }) {
  const owed = wallet.balance < 0;
  return (
    // same sizing as the other summary cards: 240-340px each, never stretched
    <Box
      sx={{
        display: "grid",
        gap: 2,
        mb: 2.5,
        gridTemplateColumns: { xs: "repeat(2, minmax(0, 1fr))", sm: "repeat(auto-fill, minmax(240px, 340px))" },
      }}
    >
      <SummaryCard tone="green" label="Received" value={money(wallet.paid)} sub="Paid to you" icon={<IndianRupee />} />
      <SummaryCard tone="red" label="My spend" value={money(wallet.spent)} sub="From your wallet" icon={<Receipt />} />
      <SummaryCard
        tone={owed ? "amber" : "blue"}
        label={owed ? "Owed to you" : "Balance in hand"}
        value={money(Math.abs(wallet.balance))}
        sub="Received − my spend"
        icon={<Wallet />}
      />
      {/* older entries only: admin/team can't add company expenses any more */}
      {wallet.companyPaid > 0 && (
        <SummaryCard tone="blue" label="Company paid" value={money(wallet.companyPaid)} sub="Logged by you, not in your wallet" icon={<Building2 />} />
      )}
    </Box>
  );
}

export default function Expenses() {
  const { confirm, notify } = useFeedback();
  const { admin } = useOutletContext() || {};
  const isSuper = admin?.role === "super";
  const [wallet, setWallet] = useState(null);
  const [wallets, setWallets] = useState([]);
  const [spentBy, setSpentBy] = useState("all");
  const [status, setStatus] = useState("all");
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [usedCategories, setUsedCategories] = useState([]);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  const latest = useRef(0); // only the newest request may update the page

  const load = useCallback(async () => {
    const req = ++latest.current;
    try {
      const [data, walletData] = await Promise.all([
        financeAPI.expenses.getAll({
          search,
          category,
          spentBy: isSuper && spentBy !== "all" ? spentBy : undefined,
          status: status !== "all" ? status : undefined,
        }),
        isSuper ? financeAPI.expenseWallets.getAll() : financeAPI.expenseWallets.mine(),
      ]);
      if (req !== latest.current) return;
      if (isSuper) setWallets(walletData.wallets || []);
      else setWallet(walletData);
      setExpenses(data.expenses || []);
      setUsedCategories(data.categories || []);
      setError("");
    } catch (e) {
      if (req === latest.current) setError(e.message);
    } finally {
      if (req === latest.current) setLoading(false);
    }
  }, [search, category, spentBy, status, isSuper]);

  useEffect(() => {
    const t = setTimeout(load, 250);
    return () => clearTimeout(t);
  }, [load]);

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFormError("");
    // set once the expense itself is saved, so a failed invoice upload can be retried
    // as an edit instead of creating the expense twice
    let savedId = editing._id;
    try {
      // the invoice fields are sent separately, not with the expense
      const { _id, invoice, invoiceFile, removeInvoice, customCategory, approved, ...fields } = editing;
      delete fields.ownerName; // display only
      const body = { ...fields, spentAt: dateToApi(editing.spentAt) };
      if (fields.category === CUSTOM) {
        body.category = (customCategory || "").trim().replace(/\s+/g, " ").toLowerCase();
        if (!body.category) throw new Error("Type a name for the custom category");
      }
      if (_id && approved) {
        // approved: only the amount and who paid it can change
        await financeAPI.expenses.update(_id, { amount: fields.amount, paidFrom: fields.paidFrom });
      } else if (_id) {
        // paid-from can't change while it waits for approval; the server ignores it
        delete body.paidFrom;
        await financeAPI.expenses.update(_id, body);
      } else {
        const created = await financeAPI.expenses.create(body);
        savedId = created.expense?._id;
      }
      if (invoiceFile && savedId) {
        await financeAPI.expenses.uploadInvoice(savedId, invoiceFile);
      } else if (removeInvoice && invoice && savedId) {
        await financeAPI.expenses.removeInvoice(savedId);
      }
      setEditing(null);
      const done = _id ? "Expense updated" : "Expense saved";
      notify(isSuper ? done : "Expense sent to the super admin for approval", "success");
      await load();
    } catch (err) {
      if (savedId && !editing._id) {
        // the expense was created but the invoice failed: keep the form open as an edit
        setEditing((cur) => ({ ...cur, _id: savedId }));
        setFormError(`Expense saved, but the invoice was not uploaded: ${err.message}`);
        load();
      } else {
        setFormError(err.message);
      }
    } finally {
      setSaving(false);
    }
  };

  // Invoices are private, so they are fetched with the sign-in header and opened
  // from a temporary blob link. The tab is opened first so popup blockers allow it.
  const viewInvoice = async (x) => {
    const win = window.open("", "_blank");
    try {
      const blob = await financeAPI.expenses.getInvoice(x._id);
      const url = URL.createObjectURL(blob);
      if (win) win.location.href = url;
      else window.location.assign(url);
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch (err) {
      win?.close();
      notify(err.message, "error");
    }
  };

  const pickInvoice = (e) => {
    const file = e.target.files?.[0];
    e.target.value = ""; // lets the same file be picked again after removing it
    if (!file) return;
    if (!INVOICE_TYPES.includes(file.type)) {
      setFormError("Invoice must be a PDF, PNG, JPEG or WebP file");
      return;
    }
    if (file.size > INVOICE_MAX_MB * 1024 * 1024) {
      setFormError(`Invoice must be ${INVOICE_MAX_MB} MB or smaller`);
      return;
    }
    setFormError("");
    setEditing((cur) => ({ ...cur, invoiceFile: file, removeInvoice: false }));
  };

  const review = async (x, approve) => {
    try {
      await (approve ? financeAPI.expenses.approve(x._id) : financeAPI.expenses.reject(x._id));
      notify(approve ? `Approved "${x.title}"` : `Rejected "${x.title}"`, "success");
      await load();
    } catch (err) {
      notify(err.message, "error");
    }
  };

  const cancel = async (x) => {
    const ok = await confirm({
      title: "Cancel expense",
      message: `Cancel "${x.title}"? It won't be sent for approval.`,
      confirmLabel: "Cancel expense",
    });
    if (!ok) return;
    try {
      await financeAPI.expenses.cancel(x._id);
      notify(`Cancelled "${x.title}"`, "success");
      await load();
    } catch (err) {
      notify(err.message, "error");
    }
  };

  const set = (k) => (e) => setEditing({ ...editing, [k]: e.target.value });

  // Built-in categories plus any custom ones already used
  const categoryOptions = [...new Set([...EXPENSE_CATEGORIES, ...usedCategories])];
  // the form also keeps the edited expense's own category, even if the list doesn't have it
  // approved expense: every field except amount and paid-from is read-only
  const locked = Boolean(editing?.approved);
  const formCategories =
    editing && editing.category && editing.category !== CUSTOM && !categoryOptions.includes(editing.category)
      ? [...categoryOptions, editing.category]
      : categoryOptions;

  // Super admin can edit any expense; admin/team only while it is still pending
  // (their edit sends it back for approval)
  const canEdit = (x) => isSuper || (x.status || "approved") === "pending";
  const startEdit = (x) => {
    setFormError("");
    setEditing({
      _id: x._id,
      title: x.title || "",
      category: x.category || "other",
      amount: String(x.amount ?? ""),
      vendor: x.vendor || "",
      method: x.method || "bank-transfer",
      spentAt: toInputDate(x.spentAt),
      note: x.note || "",
      invoice: x.invoice || null,
      // approved ones only allow amount + paid from (company or the person's own wallet)
      approved: !["pending", "rejected", "cancelled"].includes(x.status || "approved"),
      paidFrom: x.spentBy ? "mine" : "company",
      ownerName: x.spentBy?.username || x.createdBy?.username || "",
    });
  };

  if (loading) return <LoadingState text="Loading expenses..." />;

  // whose money paid: the company, or a person's own expense wallet ("My expense" for you)
  const paidFromLabel = (x) => {
    if (!x.spentBy) return "Company";
    const ownerId = x.spentBy?._id || x.spentBy;
    return String(ownerId) === String(admin?._id || admin?.id) ? "My expense" : `${x.spentBy?.username || "Personal"}'s expense`;
  };
  // admin/team filter their own list here; the super admin's filter goes to the server
  const rows = isSuper || spentBy === "all" ? expenses : expenses.filter((x) => (spentBy === "company" ? !x.spentBy : Boolean(x.spentBy)));

  const columns = [
    {
      key: "spentAt",
      label: "Date",
      value: (x) => new Date(x.spentAt).getTime(),
      render: (x) => fmtDate(x.spentAt),
    },
    {
      key: "title",
      label: "Title",
      mobile: "title",
      value: (x) => x.title,
      render: (x) => (
        <Box sx={{ minWidth: 0 }}>
          <Typography sx={{ fontWeight: 600 }}>{x.title}</Typography>
        </Box>
      ),
    },
    {
      key: "category",
      label: "Category",
      mobile: "subtitle",
      value: (x) => x.category,
      render: (x) => <Chip size="small" label={titleCase(x.category)} />,
    },
    { key: "createdBy", label: "Added by", value: (x) => x.createdBy?.username || "—" },
    {
      key: "paidFrom",
      label: "Paid from",
      value: (x) => paidFromLabel(x),
      render: (x) => {
        const company = !x.spentBy;
        return (
          <Chip
            size="small"
            variant="outlined"
            label={paidFromLabel(x)}
            sx={company ? { color: "#1d4ed8", borderColor: "#bfdbfe", bgcolor: "#eff6ff" } : { color: "#b45309", borderColor: "#fde3b0", bgcolor: "#fffaf0" }}
          />
        );
      },
    },
    {
      key: "status",
      label: "Status",
      value: (x) => x.status || "approved",
      render: (x) => <StatusBadge status={x.status || "approved"} />,
    },
    { key: "vendor", label: "Vendor", value: (x) => x.vendor || "" , render: (x) => x.vendor || "—" },
    {
      key: "amount",
      label: "Amount",
      align: "right",
      value: (x) => x.amount,
      render: (x) => (
        <Box component="span" sx={{ color: "error.main", fontWeight: 600 }}>
          {money(x.amount)}
        </Box>
      ),
    },
  ];

  return (
    <Box>
      <PageHeader
        title="Expenses"
        actions={
          <>
            <Button
              className="no-print"
              variant="contained"
              startIcon={<Plus />}
              onClick={() => {
                setFormError("");
                setEditing(blank());
              }}
            >
              Add Expense
            </Button>
          </>
        }
      />

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      {!isSuper && wallet && <WalletCards wallet={wallet} />}
      {isSuper && <TotalCards rows={rows} wallets={wallets} spentBy={spentBy} />}


      <DataTable
        columns={columns}
        rows={rows}
        minWidth={960}
        pageSize={50}
        empty={{ icon: <Receipt />, title: "No expenses", text: "No expenses match these filters." }}
        toolbar={
          <TableToolbar>
            <SearchField value={search} onChange={setSearch} placeholder="Search title or vendor..." />
            <TextField
              select
              label="Category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              sx={{ minWidth: 200, width: { md: "auto" } }}
            >
              <MenuItem value="all">All categories</MenuItem>
              {categoryOptions.map((c) => (
                <MenuItem key={c} value={c}>
                  {titleCase(c)}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              select
              label="Paid from"
              value={spentBy}
              onChange={(e) => setSpentBy(e.target.value)}
              sx={{ minWidth: 180, width: { md: "auto" } }}
            >
              <MenuItem value="all">{isSuper ? "Everyone" : "My & company"}</MenuItem>
              {!isSuper && <MenuItem value="mine">My expenses</MenuItem>}
              <MenuItem value="company">Company</MenuItem>
              {isSuper &&
                wallets.map((w) => (
                  <MenuItem key={w.adminId} value={w.adminId}>
                    {w.username}
                  </MenuItem>
                ))}
            </TextField>
            <TextField
              select
              label="Status"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              sx={{ minWidth: 160, width: { md: "auto" } }}
            >
              <MenuItem value="all">All statuses</MenuItem>
              <MenuItem value="pending">Pending</MenuItem>
              <MenuItem value="approved">Approved</MenuItem>
              <MenuItem value="rejected">Rejected</MenuItem>
              <MenuItem value="cancelled">Cancelled</MenuItem>
            </TextField>
          </TableToolbar>
        }
        // Edit (see canEdit); pending ones also get approve/reject (super) or cancel (owner)
        actions={(x) => (
          <>
            {x.note && (
              // the whole note on hover, or on tap on a phone
              <Tooltip title={x.note} enterTouchDelay={0} leaveTouchDelay={4000}>
                <IconButton size="small" aria-label={`Note for ${x.title}: ${x.note}`}>
                  <StickyNote />
                </IconButton>
              </Tooltip>
            )}
            {x.invoice && (
              <Tooltip title={`View invoice (${x.invoice.filename})`}>
                <IconButton size="small" aria-label={`View invoice for ${x.title}`} onClick={() => viewInvoice(x)}>
                  <Paperclip />
                </IconButton>
              </Tooltip>
            )}
            {canEdit(x) && (
              <Tooltip title="Edit expense">
                <IconButton size="small" color="primary" aria-label={`Edit ${x.title}`} onClick={() => startEdit(x)}>
                  <Pencil />
                </IconButton>
              </Tooltip>
            )}
            {x.status === "pending" &&
              (isSuper ? (
                <>
                  <Tooltip title="Approve">
                    <IconButton size="small" color="success" aria-label={`Approve ${x.title}`} onClick={() => review(x, true)}>
                      <Check />
                    </IconButton>
                  </Tooltip>
                  <Tooltip title="Reject">
                    <IconButton size="small" color="error" aria-label={`Reject ${x.title}`} onClick={() => review(x, false)}>
                      <X />
                    </IconButton>
                  </Tooltip>
                </>
              ) : (
                <Tooltip title="Cancel expense">
                  <IconButton size="small" color="warning" aria-label={`Cancel ${x.title}`} onClick={() => cancel(x)}>
                    <X />
                  </IconButton>
                </Tooltip>
              ))}
          </>
        )}
      />

      {editing && (
        <Modal title={editing._id ? "Edit expense" : isSuper ? "Add company expense" : "Add personal expense"} busy={saving} onClose={() => setEditing(null)}>
          <Box component="form" onSubmit={save}>
            <Grid container spacing={2} sx={{ pt: 1 }}>
              {editing.approved && (
                <Grid size={12}>
                  <Alert severity="info">
                    This expense is approved. Only the amount and who paid it can be changed.
                  </Alert>
                </Grid>
              )}
              <Grid size={12}>
                <TextField label="Title" required disabled={locked} value={editing.title} onChange={set("title")} />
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
              <Grid size={{ xs: 12, sm: 6 }}>
                <DateField
                  label="Date"
                  disabled={locked}
                  value={editing.spentAt}
                  onChange={set("spentAt")}
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField select label="Category" disabled={locked} value={editing.category} onChange={set("category")}>
                  {formCategories.map((c) => (
                    <MenuItem key={c} value={c}>
                      {titleCase(c)}
                    </MenuItem>
                  ))}
                  <MenuItem value={CUSTOM} sx={{ borderTop: 1, borderColor: "divider", fontWeight: 600 }}>
                    + Custom category…
                  </MenuItem>
                </TextField>
              </Grid>
              {editing.category === CUSTOM && (
                <Grid size={12}>
                  <TextField
                    label="Custom category"
                    required
                    autoFocus
                    value={editing.customCategory || ""}
                    onChange={set("customCategory")}
                    placeholder="e.g. Domain, Printing, Courier"
                    helperText="Saved with this expense and offered in the list next time"
                    slotProps={{ htmlInput: { maxLength: 40 } }}
                  />
                </Grid>
              )}
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField select label="Paid via" disabled={locked} value={editing.method} onChange={set("method")}>
                  {PAYMENT_METHODS.map(([v, l]) => (
                    <MenuItem key={v} value={v}>
                      {l}
                    </MenuItem>
                  ))}
                </TextField>
              </Grid>
              {editing.approved && (
                <Grid size={12}>
                  <TextField select label="Paid from" value={editing.paidFrom} onChange={set("paidFrom")}>
                    <MenuItem value="company">Company wallet</MenuItem>
                    <MenuItem value="mine" disabled={!editing.ownerName}>
                      {editing.ownerName ? `${editing.ownerName}'s own expense wallet` : "Own expense wallet"}
                    </MenuItem>
                  </TextField>
                </Grid>
              )}
        {!editing._id && (
                <Grid size={12}>
                  <Alert severity="info">
                    {isSuper
                      ? "Company expense: paid from the company wallet (assets, stationery, subscriptions…)."
                      : "Personal expense: money you paid yourself. Once approved, the company pays you back."}
                  </Alert>
                </Grid>
              )}
              <Grid size={12}>
                <TextField label="Vendor" disabled={locked} value={editing.vendor} onChange={set("vendor")} />
              </Grid>
              <Grid size={12}>
                <TextField label="Note" disabled={locked} value={editing.note} onChange={set("note")} />
              </Grid>
              <Grid size={12}>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                  Invoice / receipt (optional) · PDF, PNG, JPEG or WebP, up to {INVOICE_MAX_MB} MB
                </Typography>
                {editing.invoiceFile || (editing.invoice && !editing.removeInvoice) ? (
                  <Box
                    sx={{
                      display: "flex",
                      alignItems: "center",
                      gap: 1.5,
                      p: 1.5,
                      border: 1,
                      borderColor: "divider",
                      borderRadius: 1,
                    }}
                  >
                    <FileText size={20} />
                    <Box sx={{ minWidth: 0, flex: 1 }}>
                      <Typography noWrap sx={{ fontWeight: 600 }}>
                        {editing.invoiceFile ? editing.invoiceFile.name : editing.invoice.filename}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        {editing.invoiceFile
                          ? `${fileSize(editing.invoiceFile.size)} · uploads when you save`
                          : fileSize(editing.invoice.size || 0)}
                      </Typography>
                    </Box>
                    {!editing.invoiceFile && editing._id && (
                      <Button size="small" onClick={() => viewInvoice(editing)}>
                        View
                      </Button>
                    )}
                    <Button size="small" component="label" disabled={saving}>
                      Replace
                      <input hidden type="file" accept={INVOICE_TYPES.join(",")} onChange={pickInvoice} />
                    </Button>
                    <IconButton
                      size="small"
                      aria-label="Remove invoice"
                      disabled={saving}
                      onClick={() =>
                        setEditing((cur) => ({ ...cur, invoiceFile: null, removeInvoice: Boolean(cur.invoice) }))
                      }
                    >
                      <X />
                    </IconButton>
                  </Box>
                ) : (
                  <Button variant="outlined" component="label" startIcon={<Upload />} disabled={saving}>
                    Upload invoice
                    <input hidden type="file" accept={INVOICE_TYPES.join(",")} onChange={pickInvoice} />
                  </Button>
                )}
                {editing.removeInvoice && !editing.invoiceFile && (
                  <Typography variant="body2" color="warning.main" sx={{ mt: 1 }}>
                    The current invoice will be removed when you save.
                  </Typography>
                )}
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
                {saving ? "Saving..." : editing._id ? "Save changes" : "Save expense"}
              </Button>
            </DialogActions>
          </Box>
        </Modal>
      )}
    </Box>
  );
}
