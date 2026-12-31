import { useCallback, useEffect, useState } from "react";
import { useNavigate, useOutletContext, useSearchParams } from "react-router-dom";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import IconButton from "@mui/material/IconButton";
import Stack from "@mui/material/Stack";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import { CreditCard, FileText, Gauge, Phone, Plus, Send, Trash2, Unplug } from "lucide-react";
import { crmAPI, hasAccess } from "../services/api";
import { useKeepFresh } from "../services/useKeepFresh";
import { useFeedback } from "../components/Feedback";
import { LoadingState, SummaryCard, SummaryRow, TableToolbar } from "../components/common";
import DataTable from "../components/DataTable";
import { Panel } from "../components/parts";
import { fmtDate } from "../utils/format";
import { daysLeft } from "../utils/plan";
import { prettyPhone } from "./crm/labels";
import AutoMessage from "./whatsapp/AutoMessage";
import Chats from "./whatsapp/Chats";
import Connect, { Finish } from "./whatsapp/Connect";
import SendDialog from "./whatsapp/SendDialog";
import TemplateDialog from "./whatsapp/TemplateDialog";
import { CATEGORY, LANGUAGE, limitText, QUALITY, reasonText, templateStatus } from "./whatsapp/words";

// Each is a row of its own in the menu (Shell.jsx, Communications)
const TABS = { number: "whatsapp.read", templates: "templates.read", auto: "whatsapp.update", messages: "messages.read" };
const openTab = (me, asked) => (Object.hasOwn(TABS, asked || "") && hasAccess(me, TABS[asked]) ? asked : "number");
// what each tab shows a list of
const LIST_OF = { templates: "templates", auto: "templates" };
const LISTS = {
  templates: () => crmAPI.templates().then((r) => r.templates),
};
const two = { display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden", overflowWrap: "anywhere", whiteSpace: "normal" };

function Templates({ rows, onNew, onSend, onDelete }) {
  const columns = [
    { key: "name", label: "Name", mobile: "title", value: (t) => t.name, render: (t) => <Typography variant="body2" sx={{ fontWeight: 600, overflowWrap: "anywhere" }}>{t.name}</Typography> },
    { key: "body", label: "Message", mobile: "subtitle", sortable: false, render: (t) => <Box sx={{ ...two, minWidth: 240 }}>{t.body || "—"}</Box> },
    { key: "category", label: "Type", value: (t) => CATEGORY[t.category] || t.category },
    { key: "language", label: "Language", value: (t) => LANGUAGE[t.language] || t.language },
    {
      key: "status",
      label: "Status",
      value: (t) => templateStatus(t.status).label,
      render: (t) => (
        <Box>
          <Chip size="small" {...templateStatus(t.status)} />
          {t.reason && (
            <Typography color="textSecondary" sx={{ mt: 0.5, fontSize: 13 }}>
              {reasonText(t.reason)}
            </Typography>
          )}
        </Box>
      ),
    },
  ];
  return (
    <DataTable
      key="templates"
      rows={rows}
      columns={columns}
      getRowId={(t) => t.id}
      minWidth={860}
      countLabel="templates"
      toolbar={
        <TableToolbar
          title="All templates"
          action={
            onNew && (
              <Button variant="contained" startIcon={<Plus />} onClick={onNew}>
                New template
              </Button>
            )
          }
        />
      }
      empty={{ icon: <FileText />, title: "No templates yet", text: "WhatsApp lets a business write first only with a message Meta has approved. Make one; most are checked within a day." }}
      actions={
        (onSend || onDelete) &&
        ((t) => (
          <>
            {onSend && t.status === "APPROVED" && (
              <Tooltip title={t.cannotSend}>
                <span>
                  <Button size="small" variant="outlined" startIcon={<Send />} disabled={Boolean(t.cannotSend)} onClick={() => onSend(t)}>
                    Send
                  </Button>
                </span>
              </Tooltip>
            )}
            {onDelete && (
              <Tooltip title={`Delete ${t.name}`}>
                <IconButton size="small" color="error" aria-label={`Delete ${t.name}`} onClick={() => onDelete(t)}>
                  <Trash2 size={16} />
                </IconButton>
              </Tooltip>
            )}
          </>
        ))
      }
    />
  );
}

function NumberDetails({ account, may, onLeave }) {
  const lines = [
    ["Number", prettyPhone(account.phone)],
    ["Name customers see", account.name],
    ["Connected", [fmtDate(account.connectedAt), account.connectedBy && `by ${account.connectedBy}`].filter(Boolean).join(" ")],
  ].filter(([, value]) => value);
  return (
    <Panel title="Your number" hint="Messages are charged by Meta to the card you add in its WhatsApp Manager. Without one, they don't go out.">
      <Box component="dl" sx={{ m: 0, display: "grid", gridTemplateColumns: { xs: "minmax(0, 1fr)", sm: "200px minmax(0, 1fr)" }, columnGap: 2, rowGap: { xs: 0.25, sm: 1.25 }, fontSize: 14.5 }}>
        {lines.map(([label, value]) => (
          <Box key={label} sx={{ display: "contents" }}>
            <Box component="dt" sx={{ color: "text.secondary" }}>{label}</Box>
            <Box component="dd" sx={{ m: 0, mb: { xs: 1, sm: 0 }, fontWeight: 500 }}>{value}</Box>
          </Box>
        ))}
      </Box>
      {may && (
        <Stack direction="row" sx={{ mt: 2.5, flexWrap: "wrap", gap: 1.5 }}>
          <Button variant="outlined" startIcon={<CreditCard />} href={account.manager} target="_blank" rel="noopener noreferrer">
            Add a card in Meta
          </Button>
          <Button variant="outlined" color="error" startIcon={<Unplug />} onClick={onLeave}>
            Disconnect
          </Button>
        </Stack>
      )}
    </Panel>
  );
}

// A client's own WhatsApp number: join it through Meta, make templates, send them, see what came back
export default function WhatsApp() {
  const { admin: me } = useOutletContext();
  const { confirm, notify } = useFeedback();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const may = (permission) => hasAccess(me, permission);
  const tab = openTab(me, params.get("tab"));
  const [data, setData] = useState(null);
  const [lists, setLists] = useState({ templates: null });
  const [error, setError] = useState("");
  const [listFailed, setListFailed] = useState({}); // which list, and why
  const [making, setMaking] = useState(null); // what the new template starts with
  const [sending, setSending] = useState(null);

  const load = useCallback(() => crmAPI.whatsapp().then((d) => (setData(d), setError("")), (e) => setError(e.message)), []);
  const joined = Boolean(data?.account && !data.account.lost);
  const list = LIST_OF[tab];
  const loadList = useCallback(
    () =>
      joined && list
        ? LISTS[list]().then(
            (rows) => {
              setLists((l) => ({ ...l, [list]: rows }));
              setListFailed({});
            },
            (e) => setListFailed({ list, message: e.message }),
          )
        : Promise.resolve(),
    [joined, list],
  );
  useEffect(() => {
    load();
  }, [load]);
  useEffect(() => {
    loadList();
  }, [loadList]);
  useKeepFresh(loadList, 30000); // Meta's yes shows by itself

  if (error && !data) return <Alert severity="error">{error}</Alert>;
  if (!data) return <LoadingState text="Loading WhatsApp..." />;
  const { account } = data;
  if (!joined) return <Connect signup={data.signup} may={may("whatsapp.update")} lost={Boolean(account?.lost)} onDone={load} />;

  if (tab === "messages") return account.ready ? <Chats me={me} canSend={may("messages.create")} /> : <Finish account={account} may={may("whatsapp.update")} onDone={load} />;

  const quality = QUALITY[account.quality];
  const rows = lists[list];
  const listError = listFailed.list === list && listFailed.message;
  const ends = account.endsAt ? daysLeft(account.endsAt) : null;
  const waiting = (lists.templates || []).filter((t) => t.status === "PENDING").length;
  const removing = async (options, remove, after) => {
    if (!(await confirm(options))) return;
    try {
      await remove();
      await after();
    } catch (e) {
      notify(e.message, "error");
    }
  };
  const removeTemplate = (t) =>
    removing(
      { title: `Delete ${t.name}?`, message: "It is deleted at Meta too, and this can't be undone. You may not be able to use the same name again for 30 days.", confirmLabel: "Delete template" },
      () => crmAPI.deleteTemplate(t.id),
      async () => {
        await loadList();
        notify("Template deleted", "success");
      },
    );
  const leave = () =>
    removing(
      { title: "Disconnect WhatsApp?", message: "The CRM stops sending from this number, and new replies won't show here. The number and its templates stay yours in Meta.", confirmLabel: "Disconnect" },
      () => crmAPI.disconnectWhatsApp(),
      async () => {
        setLists({ templates: null });
        await load();
        notify("WhatsApp disconnected", "success");
      },
    );

  return (
    <Box>
      {!account.ready && <Finish account={account} may={may("whatsapp.update")} onDone={load} />}
      {account.ready && account.problem && <Alert severity="warning" sx={{ mb: 1.5 }}>{`Meta says: ${account.problem}`}</Alert>}
      {ends !== null && ends <= 10 && (
        <Alert severity="warning" sx={{ mb: 1.5 }}>
          {`Meta's permission ends on ${fmtDate(account.endsAt)}. After that, connect WhatsApp again from this page.`}
        </Alert>
      )}

      <SummaryRow>
        <SummaryCard tone="green" icon={<Phone />} label="Number" value={prettyPhone(account.phone)} sub={account.name} />
        <SummaryCard tone={quality?.color || "blue"} icon={<Gauge />} label="Quality" value={quality?.label || "Not rated yet"} sub={quality ? "Meta's rating" : null} />
        {limitText(account.limit) && <SummaryCard tone="violet" icon={<Send />} label="Limit in 24 hours" value={limitText(account.limit)} sub="You can write first to" />}
        {lists.templates && <SummaryCard tone="amber" icon={<FileText />} label="Approved templates" value={lists.templates.filter((t) => t.status === "APPROVED").length} sub={waiting ? `${waiting} in review` : null} />}
      </SummaryRow>

      {tab === "number" ? (
        <NumberDetails account={account} may={may("whatsapp.update")} onLeave={leave} />
      ) : (
        <>
          {listError && <Alert severity="error" sx={{ mb: 1.5 }}>{listError}</Alert>}
          {!rows ? (
            !listError && <LoadingState />
          ) : tab === "auto" && !data.automation ? (
            <Panel
              title="Automation is in the Boost Up and Grow plans"
              hint="Every new lead gets your WhatsApp message by itself, the moment it is added."
              action={me.isOwner && <Button variant="contained" onClick={() => navigate("/dashboard/plan")}>See plans</Button>}
            />
          ) : tab === "auto" ? (
            <AutoMessage templates={rows} sources={data.sources} welcome={account.welcome} ready={account.ready} onMake={may("templates.create") ? setMaking : null} onDone={load} />
          ) : (
            <Templates rows={rows} onNew={may("templates.create") ? () => setMaking({}) : null} onSend={account.ready && may("messages.create") ? setSending : null} onDelete={may("templates.delete") ? removeTemplate : null} />
          )}
        </>
      )}

      {making && (
        <TemplateDialog
          start={making}
          categories={data.categories}
          languages={data.languages}
          onClose={() => setMaking(null)}
          onDone={async () => {
            await loadList();
            notify("Sent to Meta. Its status shows here", "success");
          }}
        />
      )}
      {sending && <SendDialog template={sending} onClose={() => setSending(null)} onDone={() => notify("Message sent", "success")} />}
    </Box>
  );
}
