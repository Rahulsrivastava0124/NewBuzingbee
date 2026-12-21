import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Tab from "@mui/material/Tab";
import Tabs from "@mui/material/Tabs";
import Typography from "@mui/material/Typography";
import { ArrowLeft, BookOpen, IndianRupee, Receipt, Wallet } from "lucide-react";
import { adminAPI, financeAPI } from "../../services/api";
import { useFeedback } from "../../components/Feedback";
import { LoadingState, PageHeader, SummaryCard } from "../../components/common";
import DataTable from "../../components/DataTable";
import { StatusBadge } from "./shared";
import { fmtDate, money, titleCase } from "./format";
import PayWalletModal from "./PayWalletModal";

// two per row on phones; from md up all cards share one row, however many there are
const CARDS = {
  display: "grid",
  gap: 2,
  mb: 2.5,
  gridTemplateColumns: { xs: "repeat(2, minmax(0, 1fr))", md: "none" },
  gridAutoFlow: { md: "column" },
  gridAutoColumns: { md: "minmax(0, 1fr)" },
};

// Money in and money out each get their own column, like the company ledger
const amountCol = (type, label, color) => ({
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
});

/*
 * Super admin: one user's expense wallet (Users › View). Their expenses, their wallet ledger
 * (payouts in, approved own-pocket expenses out) and Pay / add balance.
 */
export default function UserWallet() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { notify } = useFeedback();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [tab, setTab] = useState("expenses");
  const [paying, setPaying] = useState(false);

  const load = useCallback(async () => {
    try {
      const [users, walletData, expenseData, ledger] = await Promise.all([
        adminAPI.listUsers(),
        financeAPI.expenseWallets.getAll(),
        financeAPI.expenses.getAll({ spentBy: id }),
        financeAPI.wallet.getLedger({ person: id }),
      ]);
      const user = users.find((u) => String(u._id) === id);
      if (!user) throw new Error("User not found");
      setData({
        user,
        wallet: (walletData.wallets || []).find((w) => String(w.adminId) === id) || null,
        expenses: expenseData.expenses || [],
        ledger,
      });
      setError("");
    } catch (e) {
      setError(e.message);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  if (!data && !error) return <LoadingState text="Loading wallet..." />;
  if (!data) return <Alert severity="error">{error}</Alert>;

  const { user, wallet, expenses, ledger } = data;
  const balance = wallet?.balance || 0;
  const owed = balance < 0;
  const pending = expenses.filter((x) => x.status === "pending");

  return (
    <Box>
      <PageHeader
        title={user.username}
        subtitle={`${titleCase(user.role || "admin")} · ${user.email}`}
        actions={
          <>
            <Button variant="outlined" startIcon={<ArrowLeft />} onClick={() => navigate("/dashboard/users")}>
              Users
            </Button>
            <Button variant="contained" startIcon={<IndianRupee />} onClick={() => setPaying(true)}>
              Pay / add balance
            </Button>
          </>
        }
      />

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      <Box sx={CARDS}>
        <SummaryCard
          tone={owed ? "amber" : "green"}
          label={owed ? "Owed to them" : "Balance in hand"}
          value={money(Math.abs(balance))}
          icon={<Wallet />}
        />
        <SummaryCard tone="red" label="Spent" value={money(wallet?.spent || 0)} icon={<Receipt />} />
        <SummaryCard tone="green" label="Received" value={money(wallet?.paid || 0)} icon={<IndianRupee />} />
        {pending.length > 0 && (
          <SummaryCard
            tone="blue"
            label="Waiting approval"
            value={money(pending.reduce((s, x) => s + x.amount, 0))}
            sub={`${pending.length} pending`}
            icon={<Receipt />}
          />
        )}
      </Box>

      <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ mb: 2 }}>
        <Tab value="expenses" label={`Expenses (${expenses.length})`} />
        <Tab value="ledger" label="Ledger" />
      </Tabs>

      {tab === "expenses" ? (
        <DataTable
          columns={[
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
                <>
                  <Typography sx={{ fontWeight: 600 }}>{x.title}</Typography>
                  {x.note && (
                    <Typography variant="body2" color="text.secondary">
                      {x.note}
                    </Typography>
                  )}
                </>
              ),
            },
            {
              key: "category",
              label: "Category",
              mobile: "subtitle",
              value: (x) => x.category,
              render: (x) => <Chip size="small" label={titleCase(x.category)} />,
            },
            { key: "vendor", label: "Vendor", value: (x) => x.vendor || "", render: (x) => x.vendor || "—" },
            {
              key: "status",
              label: "Status",
              value: (x) => x.status || "approved",
              render: (x) => <StatusBadge status={x.status || "approved"} />,
            },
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
          ]}
          rows={expenses}
          minWidth={760}
          pageSize={50}
          empty={{ icon: <Receipt />, title: "No expenses", text: `${user.username} hasn't spent from their own wallet yet.` }}
        />
      ) : (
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
              value: (e) => e.description,
            },
            { key: "category", label: "Category", mobile: "subtitle", value: (e) => titleCase(e.category) },
            amountCol("debit", "Spent", "error.main"),
            amountCol("credit", "Received", "success.main"),
            {
              key: "balanceAfter",
              label: "Balance",
              align: "right",
              value: (e) => e.balanceAfter,
              render: (e) => (
                <Box component="span" sx={{ color: e.balanceAfter < 0 ? "warning.dark" : undefined }}>
                  {money(e.balanceAfter)}
                </Box>
              ),
            },
          ]}
          rows={ledger.entries || []}
          minWidth={760}
          pageSize={50}
          empty={{
            icon: <BookOpen />,
            title: "No entries",
            text: "Payments to them and their approved expenses show here.",
          }}
        />
      )}

      {paying && (
        <PayWalletModal
          user={user}
          wallet={wallet}
          onClose={() => setPaying(false)}
          onPaid={(message) => {
            setPaying(false);
            notify(message, "success");
            load();
          }}
        />
      )}
    </Box>
  );
}
