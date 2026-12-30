import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Alert from "@mui/material/Alert";
import Autocomplete from "@mui/material/Autocomplete";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import IconButton from "@mui/material/IconButton";
import ListItemIcon from "@mui/material/ListItemIcon";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import { adminAPI, financeAPI } from "../../services/api";
import { useFeedback } from "../../components/Feedback";
import useMay from "../../utils/useMay";
import { LoadingState, SearchField, SummaryCard, SummaryRow } from "../../components/common";
import DataTable from "../../components/DataTable";
import { money } from "./format";

import { ClipboardClock, Contact, Eye, FilePlus, IndianRupee, MoreVertical, Pencil, Plus, Trash2, Wallet } from "lucide-react";

// Where a client stands on payments, shown as a filled pill
const STATUS = {
  overdue: { label: "Overdue", bg: "#b91c1c" },
  due: { label: "Due", bg: "#b45309" },
  paid: { label: "Paid up", bg: "#166534" },
  none: { label: "No invoices", bg: "#9ca3af" },
};
const statusOf = (c) =>
  c.nextDue?.overdueCount > 0 ? "overdue" : c.outstanding > 0 ? "due" : c.invoiceCount > 0 ? "paid" : "none";

function Initial({ text }) {
  return (
    <Box
      sx={{ width: 34, height: 34, flexShrink: 0, borderRadius: 1, display: "grid", placeItems: "center", bgcolor: "#f1f1f4", color: "text.secondary", fontWeight: 600, fontSize: 14 }}
    >
      {(text || "?").trim().charAt(0).toUpperCase()}
    </Box>
  );
}

// what a client is for permissions
const kindOf = (c) => (c.personal ? "personalClients" : "companyClients");

function MoreActions({ client, onPay, onInvoice, onDelete }) {
  const [anchor, setAnchor] = useState(null);
  const close = () => setAnchor(null);
  if (!onInvoice && !onDelete && !(onPay && client.nextDue)) return null;
  const run = (fn) => () => {
    close();
    fn(client);
  };
  return (
    <>
      <Tooltip title="More">
        <IconButton size="small" aria-label={`More actions for ${client.name}`} onClick={(e) => setAnchor(e.currentTarget)}>
          <MoreVertical size={18} />
        </IconButton>
      </Tooltip>
      <Menu anchorEl={anchor} open={Boolean(anchor)} onClose={close} anchorOrigin={{ vertical: "bottom", horizontal: "right" }} transformOrigin={{ vertical: "top", horizontal: "right" }}>
        {onPay && client.nextDue && (
          <MenuItem onClick={run(onPay)}>
            <ListItemIcon>
              <IndianRupee size={16} />
            </ListItemIcon>
            Record payment
          </MenuItem>
        )}
        {onInvoice && (
          <MenuItem onClick={run(onInvoice)}>
            <ListItemIcon>
              <FilePlus size={16} />
            </ListItemIcon>
            New invoice
          </MenuItem>
        )}
        {onDelete && (
          <MenuItem onClick={run(onDelete)} sx={{ color: "error.main" }}>
            <ListItemIcon sx={{ color: "inherit" }}>
              <Trash2 size={16} />
            </ListItemIcon>
            Delete client
          </MenuItem>
        )}
      </Menu>
    </>
  );
}

export default function Clients() {
  const may = useMay();
  const navigate = useNavigate();
  const { confirm, notify } = useFeedback();
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [team, setTeam] = useState([]);
  const [me, setMe] = useState(null);
  const [managerFilter, setManagerFilter] = useState("all");

  useEffect(() => {
    adminAPI.listOffice().then(setTeam).catch(() => {});
    adminAPI
      .getProfile()
      .then((res) => setMe(res?.admin || null))
      .catch(() => {});
  }, []);

  const load = useCallback(async () => {
    try {
      const data = await financeAPI.clients.getAll({
        search,
        managedBy: managerFilter === "all" ? "" : managerFilter,
      });
      setClients(data.clients || []);
      setError("");
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [search, managerFilter]);

  useEffect(() => {
    const t = setTimeout(load, 250); // debounce typing
    return () => clearTimeout(t);
  }, [load]);

  const remove = async (c) => {
    const ok = await confirm({
      title: "Delete client",
      message: `Delete client "${c.name}"?`,
      confirmLabel: "Delete",
    });
    if (!ok) return;
    try {
      await financeAPI.clients.delete(c._id);
      notify("Client deleted", "success");
      await load();
    } catch (err) {
      notify(err.message, "error");
    }
  };

  if (loading) return <LoadingState text="Loading clients..." />;

  const view = (c) => navigate(`/dashboard/finance/clients/${c._id}`);

  const sum = (k) => clients.reduce((t, c) => t + (c[k] || 0), 0);
  const overdue = clients.filter((c) => statusOf(c) === "overdue").length;
  // Admin/team only see their own clients, managed by them or by the company
  const isSuper = me?.role === "super";
  const managerOptions = isSuper
    ? [
        { id: "all", label: "Everyone" },
        { id: "me", label: "Me" },
        { id: "none", label: "Unassigned" },
        ...team.map((t) => ({ id: t._id, label: t.username })),
      ]
    : [
        { id: "all", label: "All my clients" },
        { id: "me", label: "Managed by me" },
        { id: "none", label: "Company" },
      ];

  const columns = [
    {
      key: "company",
      label: "Client",
      mobile: "title",
      value: (c) => c.company || c.name,
      render: (c) => (
        <Stack direction="row" spacing={1.5} sx={{ alignItems: "center", minWidth: 0 }}>
          <Initial text={c.company || c.name} />
          <Typography sx={{ fontWeight: 500, fontSize: 14 }} noWrap>
            {c.company || c.name}
          </Typography>
          {c.personal && <Chip size="small" variant="outlined" label="Personal" />}
        </Stack>
      ),
    },
    { key: "name", label: "Contact person", value: (c) => c.name },
    { key: "phone", label: "Mobile", value: (c) => c.phone || "—" },
    { key: "city", label: "City", value: (c) => c.city || "—" },
    {
      key: "outstanding",
      label: "Dues",
      align: "right",
      value: (c) => c.outstanding,
      render: (c) =>
        c.outstanding > 0 ? (
          <Box component="span" sx={{ color: "error.main", fontWeight: 600 }}>
            {money(c.outstanding)}
          </Box>
        ) : (
          <Box component="span" sx={{ color: "text.disabled" }}>
            —
          </Box>
        ),
    },
    {
      key: "status",
      label: "Status",
      value: (c) => STATUS[statusOf(c)].label,
      render: (c) => {
        const st = STATUS[statusOf(c)];
        return <Chip size="small" label={st.label} sx={{ bgcolor: st.bg, color: "#fff", fontWeight: 600, height: 22, fontSize: 12 }} />;
      },
    },
    {
      key: "managedBy",
      label: "Managed by",
      value: (c) => c.managedBy?.username || "",
      render: (c) =>
        c.managedBy?.username || (
          <Typography component="span" color="text.secondary" sx={{ fontSize: 14 }}>
            {isSuper ? "Unassigned" : "Company"}
          </Typography>
        ),
    },
  ];

  return (
    <Box>
      <SummaryRow>
        <SummaryCard tone="violet" label="Total invoiced" value={money(sum("invoiced"))} sub={`${clients.length} clients`} icon={<Wallet />} />
        <SummaryCard tone="green" label="Total received" value={money(sum("paid"))} icon={<IndianRupee />} />
        <SummaryCard
          tone={overdue ? "red" : "amber"}
          label="Total dues"
          value={money(sum("outstanding"))}
          sub={overdue ? `${overdue} overdue` : undefined}
          icon={<ClipboardClock />}
        />
      </SummaryRow>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      <DataTable
        columns={columns}
        rows={clients}
        minWidth={1000}
        onRowClick={view}
        countLabel="clients"
        empty={{ icon: <Contact />, title: "No clients", text: "Add your first client to start invoicing." }}
        toolbar={
          <Stack
            direction={{ xs: "column", md: "row" }}
            spacing={1.5}
            sx={{ alignItems: { md: "center" }, px: { xs: 0.5, sm: 1 } }}
          >
            <Typography variant="h6" sx={{ flex: 1, fontSize: 17 }}>
              Clients
            </Typography>
            <SearchField value={search} onChange={setSearch} placeholder="Name, company, phone..." sx={{ width: { md: 260 } }} />
            <Autocomplete
              disableClearable
              options={managerOptions}
              value={managerOptions.find((o) => o.id === managerFilter) || managerOptions[0]}
              onChange={(_, o) => setManagerFilter(o.id)}
              isOptionEqualToValue={(a, b) => a.id === b.id}
              renderInput={(params) => <TextField {...params} label="Managed by" />}
              sx={{ width: { md: 200 } }}
            />
            {(may("companyClients.create") || may("personalClients.create")) && (
              <Button variant="contained" startIcon={<Plus />} onClick={() => navigate("/dashboard/finance/clients/new")} sx={{ flexShrink: 0 }}>
                Add client
              </Button>
            )}
          </Stack>
        }
        actions={(c) => (
          <>
            <Tooltip title="View">
              <IconButton size="small" aria-label="View" onClick={() => view(c)}>
                <Eye size={18} />
              </IconButton>
            </Tooltip>
            {may(`${kindOf(c)}.update`) && (
              <Tooltip title="Edit">
                <IconButton size="small" aria-label="Edit" onClick={() => navigate(`/dashboard/finance/clients/${c._id}/edit`)}>
                  <Pencil size={17} />
                </IconButton>
              </Tooltip>
            )}
            <MoreActions
              client={c}
              onPay={may("payments.create") && ((x) => navigate(`/dashboard/finance/invoices/${x.nextDue.invoiceId}?pay=1`))}
              onInvoice={may("invoices.create") && ((x) => navigate(`/dashboard/finance/invoices/new?client=${x._id}`))}
              onDelete={may(`${kindOf(c)}.delete`) && remove}
            />
          </>
        )}
      />
    </Box>
  );
}
