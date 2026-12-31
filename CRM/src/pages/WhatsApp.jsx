import { Fragment, useCallback, useEffect, useState } from "react";
import { useNavigate, useOutletContext, useSearchParams } from "react-router-dom";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import IconButton from "@mui/material/IconButton";
import Stack from "@mui/material/Stack";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import { CreditCard, FileText, Gauge, HeartPulse, Pencil, Phone, Plus, Send, Trash2, Unplug } from "lucide-react";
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
import HealthDialog from "./whatsapp/HealthDialog";
import ProfileDialog from "./whatsapp/ProfileDialog";
import SendDialog from "./whatsapp/SendDialog";
import TemplateDialog from "./whatsapp/TemplateDialog";
import { useConnect } from "./whatsapp/useConnect";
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

const numberStatus = (n) => {
  if (n.lost) return { label: "Connect again", color: "error" };
  if (!n.ready) return { label: "Not finished", color: "warning" };
  return n.problem ? { label: "Needs attention", color: "warning" } : { label: "Live", color: "success" };
};

function Numbers({ rows, signup, may, onConnected, onEdit, onHealth, onMain, onLeave }) {
  const { connect, can, off, busy, error } = useConnect({ signup, may, onDone: onConnected });
  const columns = [
    {
      key: "phone",
      label: "Number",
      mobile: "title",
      value: (n) => n.phone,
      render: (n) => (
        <Stack direction="row" sx={{ alignItems: "center", gap: 1, whiteSpace: "nowrap", fontWeight: 600 }}>
          {prettyPhone(n.phone)}
          {rows.length > 1 && n === rows[0] && <Chip size="small" color="info" label="Main" />}
        </Stack>
      ),
    },
    { key: "name", label: "Name customers see", value: (n) => n.name || "—" },
    { key: "status", label: "Status", value: (n) => numberStatus(n).label, render: (n) => <Chip size="small" {...numberStatus(n)} /> },
    {
      key: "health",
      label: "Health",
      sortable: false,
      render: (n) =>
        n.ready && !n.lost ? (
          <Button size="small" variant="outlined" startIcon={<HeartPulse />} onClick={() => onHealth(n)} sx={{ whiteSpace: "nowrap" }}>
            Check status
          </Button>
        ) : (
          "—"
        ),
    },
    { key: "quality", label: "Quality", value: (n) => QUALITY[n.quality]?.label || "Not rated" },
    { key: "limit", label: "Daily limit", value: (n) => limitText(n.limit) || "—" },
    { key: "connected", label: "Connected on", value: (n) => n.connectedAt, render: (n) => <Box component="span" title={n.connectedBy ? `By ${n.connectedBy}` : undefined} sx={{ whiteSpace: "nowrap" }}>{fmtDate(n.connectedAt)}</Box> },
  ];
  return (
    <>
      {error && <Alert severity="error" sx={{ mb: 1.5 }}>{error}</Alert>}
      <DataTable
        key="numbers"
        rows={rows}
        columns={columns}
        getRowId={(n) => n.id}
        minWidth={1120}
        countLabel="numbers"
        toolbar={
          <TableToolbar
            title="Your numbers"
            action={
              can && (
                <Button variant="contained" startIcon={<Plus />} onClick={connect} disabled={off}>
                  {busy ? "Finish in Meta's window..." : "Connect a number"}
                </Button>
              )
            }
          />
        }
        actions={
          may &&
          ((n) => (
            <>
              {n.lost && can && (
                <Button size="small" variant="outlined" onClick={connect} disabled={off}>
                  Connect again
                </Button>
              )}
              {!n.lost && n.ready && (
                <Button size="small" variant="outlined" startIcon={<Pencil />} onClick={() => onEdit(n)}>
                  Edit
                </Button>
              )}
              {!n.lost && n.ready && n !== rows[0] && (
                <Button size="small" variant="outlined" onClick={() => onMain(n)}>
                  Make main
                </Button>
              )}
              <Tooltip title="Add a card in Meta">
                <IconButton size="small" aria-label={`Add a card for ${prettyPhone(n.phone)} in Meta`} href={n.manager} target="_blank" rel="noopener noreferrer">
                  <CreditCard size={16} />
                </IconButton>
              </Tooltip>
              <Tooltip title="Disconnect">
                <IconButton size="small" color="error" aria-label={`Disconnect ${prettyPhone(n.phone)}`} onClick={() => onLeave(n)}>
                  <Unplug size={16} />
                </IconButton>
              </Tooltip>
            </>
          ))
        }
      />
      <Typography color="textSecondary" sx={{ mt: 1.5, px: 0.5, fontSize: 14 }}>
        Meta charges you for messages, not BuzingBee. Without a card in Meta you can only answer customers who write to you, up to 1,000 messages a month.
      </Typography>
    </>
  );
}

// A client's own WhatsApp numbers: join them through Meta, make templates, send them, see what came back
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
  const [editing, setEditing] = useState(null); // a number's profile
  const [checking, setChecking] = useState(null); // a number's health

  const load = useCallback(() => crmAPI.whatsapp().then((d) => (setData(d), setError("")), (e) => setError(e.message)), []);
  const joined = Boolean(data?.account && !data.account.lost); // the main one, which the other tabs are about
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
  const { account, accounts } = data;
  const works = tab === "number" ? accounts.some((n) => !n.lost) : joined;
  if (!works) return <Connect signup={data.signup} may={may("whatsapp.update")} lost={Boolean(account?.lost)} onDone={load} />;

  if (tab === "messages") return account.ready ? <Chats me={me} canSend={may("messages.create")} /> : <Finish account={account} may={may("whatsapp.update")} onDone={load} />;

  const quality = QUALITY[account.quality];
  const rows = lists[list];
  const listError = listFailed.list === list && listFailed.message;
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
  const leave = (n) =>
    removing(
      { title: `Disconnect ${prettyPhone(n.phone)}?`, message: "The CRM stops sending from this number, and new replies to it won't show here. The number and its templates stay yours in Meta.", confirmLabel: "Disconnect" },
      () => crmAPI.disconnectWhatsApp(n.id),
      async () => {
        setLists({ templates: null });
        await load();
        notify("Number disconnected", "success");
      },
    );
  const makeMain = (n) =>
    removing(
      {
        title: `Make ${prettyPhone(n.phone)} the main number?`,
        message: `New chats, campaigns and the automatic message go from it. Customers who wrote to another number still get their answers from that one.${n.wabaId === account.wabaId ? "" : " This number has templates of its own, so check Automation and your planned campaigns after this."}`,
        confirmLabel: "Make main",
        destructive: false,
      },
      () => crmAPI.mainWhatsApp(n.id),
      async () => {
        setLists({ templates: null });
        await load();
        notify("Main number changed", "success");
      },
    );
  const shown = tab === "number" ? accounts : [account];

  return (
    <Box>
      {shown.filter((n) => !n.lost).map((n) => (
        <Fragment key={n.id}>
          {!n.ready && <Finish account={n} may={may("whatsapp.update")} onDone={load} />}
          {n.ready && n.problem && <Alert severity="warning" sx={{ mb: 1.5 }}>{`Meta says about ${prettyPhone(n.phone)}: ${n.problem}`}</Alert>}
          {n.endsAt && daysLeft(n.endsAt) <= 10 && (
            <Alert severity="warning" sx={{ mb: 1.5 }}>
              {`Meta's permission for ${prettyPhone(n.phone)} ends on ${fmtDate(n.endsAt)}. After that, connect it again from Channels.`}
            </Alert>
          )}
        </Fragment>
      ))}

      {tab === "number" ? (
        <Numbers rows={accounts} signup={data.signup} may={may("whatsapp.update")} onConnected={load} onEdit={setEditing} onHealth={setChecking} onMain={makeMain} onLeave={leave} />
      ) : (
        <>
          <SummaryRow>
            <SummaryCard tone="green" icon={<Phone />} label="Number" value={prettyPhone(account.phone)} sub={account.name} />
            <SummaryCard tone={quality?.color || "blue"} icon={<Gauge />} label="Quality" value={quality?.label || "Not rated yet"} sub={quality ? "Meta's rating" : null} />
            {limitText(account.limit) && <SummaryCard tone="violet" icon={<Send />} label="Limit in 24 hours" value={limitText(account.limit)} sub="You can write first to" />}
            {lists.templates && <SummaryCard tone="amber" icon={<FileText />} label="Approved templates" value={lists.templates.filter((t) => t.status === "APPROVED").length} sub={waiting ? `${waiting} in review` : null} />}
          </SummaryRow>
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

      {editing && <ProfileDialog number={editing} onClose={() => setEditing(null)} onDone={() => notify("Saved. WhatsApp can take a few minutes to show it", "success")} />}
      {checking && <HealthDialog number={checking} onClose={() => setChecking(null)} />}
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
