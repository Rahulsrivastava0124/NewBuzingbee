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
import { Copy, CreditCard, Eye, FileText, HeartPulse, Pencil, Plus, Send, Star, Trash2, Unplug } from "lucide-react";
import { crmAPI, hasAccess } from "../services/api";
import { useKeepFresh } from "../services/useKeepFresh";
import { useFeedback } from "../components/Feedback";
import { LoadingState, SearchField, TableToolbar } from "../components/common";
import DataTable from "../components/DataTable";
import { Panel } from "../components/parts";
import { fmtDate } from "../utils/format";
import { daysLeft } from "../utils/plan";
import { filterSelect } from "./crm/filters";
import { prettyPhone } from "./crm/labels";
import AutoMessage from "./whatsapp/AutoMessage";
import useDemo from "../utils/useDemo";
import Chats from "./whatsapp/Chats";
import Connect, { Finish } from "./whatsapp/Connect";
import DemoConnect from "./whatsapp/DemoConnect";
import { demoJoined } from "./whatsapp/demoWhatsapp";
import HealthDialog from "./whatsapp/HealthDialog";
import ProfileDialog from "./whatsapp/ProfileDialog";
import Spend from "./whatsapp/Spend";
import SendDialog from "./whatsapp/SendDialog";
import TemplateDialog from "./whatsapp/TemplateDialog";
import TemplateLibrary from "./whatsapp/TemplateLibrary";
import TemplateView from "./whatsapp/TemplateView";
import { useConnect } from "./whatsapp/useConnect";
import { CATEGORY, copyOf, editOf, KIND, LANGUAGE, limitText, QUALITY, reasonText, templateStatus, TOP } from "./whatsapp/words";

// Each is a row of its own in the menu (Shell.jsx, WhatsApp)
const TABS = { number: "whatsapp.read", templates: "templates.read", library: "templates.create", auto: "whatsapp.update", messages: "messages.read", spend: "whatsapp.update" };
const openTab = (me, asked) => (Object.hasOwn(TABS, asked || "") && hasAccess(me, TABS[asked]) ? asked : "number");
// what each tab shows a list of
const LIST_OF = { templates: "templates", auto: "templates" };
const LISTS = {
  templates: crmAPI.templates, // { templates, missing }
};
const two = { display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden", overflowWrap: "anywhere", whiteSpace: "normal" };

// many: more than one number, so each says whose it is
function Templates({ rows, many, onNew, onView, onSend, onDelete }) {
  const [search, setSearch] = useState("");
  const [only, setOnly] = useState({ category: "", status: "", language: "" });
  const words = search.trim().toLowerCase();
  const filtered = words || Object.values(only).some(Boolean);
  const found = rows.filter((t) => Object.entries(only).every(([key, v]) => !v || t[key] === v) && (!words || `${t.name} ${t.id} ${t.body}`.toLowerCase().includes(words)));
  // a choice for each one the list has
  const filter = (label, key, say) => filterSelect(label, only[key], (v) => setOnly({ ...only, [key]: v }), Object.fromEntries([...new Set([...rows.map((t) => t[key]), only[key]])].filter(Boolean).map((v) => [v, say(v)])), 130);
  const columns = [
    // Meta's own id of the template
    { key: "wid", label: "WID", value: (t) => t.id, render: (t) => <Box component="span" sx={{ color: "text.secondary", whiteSpace: "nowrap" }}>{t.id}</Box> },
    {
      key: "name",
      label: "Name",
      mobile: "title",
      value: (t) => t.name,
      render: (t) => (
        <>
          <Typography variant="body2" sx={{ minWidth: { md: 125 }, fontWeight: 500, overflowWrap: "anywhere" }}>{t.name}</Typography>
          {many && <Typography color="textSecondary" sx={{ fontSize: 13 }}>{t.phones.map(prettyPhone).join(", ")}</Typography>}
        </>
      ),
    },
    { key: "body", label: "Message", mobile: "subtitle", sortable: false, render: (t) => <Box sx={{ ...two, minWidth: 115 }}>{t.body || "—"}</Box> },
    { key: "kind", label: "Type", value: (t) => KIND[t.kind] || (t.media ? TOP[t.media.type] : "Text") },
    {
      key: "category",
      label: "Category",
      value: (t) => CATEGORY[t.category] || t.category,
      render: (t) => (
        <>
          {CATEGORY[t.category] || t.category}
          <Typography color="textSecondary" sx={{ fontSize: 13 }}>{LANGUAGE[t.language] || t.language}</Typography>
        </>
      ),
    },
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
      rows={found}
      columns={columns}
      getRowId={(t) => t.id}
      minWidth={1000}
      countLabel="templates"
      toolbar={
        <TableToolbar
          title="All templates"
          action={
            onNew && (
              <Button variant="contained" startIcon={<Plus />} onClick={() => onNew({})}>
                New template
              </Button>
            )
          }
        >
          {rows.length > 0 && filter("Category", "category", (v) => CATEGORY[v] || v)}
          {rows.length > 0 && filter("Status", "status", (v) => templateStatus(v).label)}
          {rows.length > 0 && filter("Language", "language", (v) => LANGUAGE[v] || v)}
          {rows.length > 0 && <SearchField value={search} onChange={setSearch} placeholder="Search templates..." />}
        </TableToolbar>
      }
      empty={filtered ? { icon: <FileText />, title: "No template found", text: "Try another word or filter." } : { icon: <FileText />, title: "No templates yet", text: "WhatsApp lets a business write first only with a message Meta has approved. Make one; most are checked within a day." }}
      actions={
        (t) => (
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
            <Tooltip title="View">
              <IconButton size="small" aria-label={`View ${t.name}`} onClick={() => onView(t)}>
                <Eye size={16} />
              </IconButton>
            </Tooltip>
            {onNew && (
              <Tooltip title={t.cannotEdit || "Edit"}>
                <span>
                  <IconButton size="small" aria-label={`Edit ${t.name}`} disabled={Boolean(t.cannotEdit)} onClick={() => onNew(editOf(t))}>
                    <Pencil size={16} />
                  </IconButton>
                </span>
              </Tooltip>
            )}
            {onNew && (
              <Tooltip title="Make a copy">
                <IconButton size="small" aria-label={`Make a copy of ${t.name}`} onClick={() => onNew(copyOf(t))}>
                  <Copy size={16} />
                </IconButton>
              </Tooltip>
            )}
            {onDelete && (
              <Tooltip title="Delete">
                <IconButton size="small" color="error" aria-label={`Delete ${t.name}`} onClick={() => onDelete(t)}>
                  <Trash2 size={16} />
                </IconButton>
              </Tooltip>
            )}
          </>
        )
      }
    />
  );
}

const numberStatus = (n) => {
  if (n.lost) return { label: "Connect again", color: "error" };
  if (!n.ready) return { label: "Not finished", color: "warning" };
  return n.problem ? { label: "Needs attention", color: "warning" } : { label: "Live", color: "success" };
};

function Numbers({ rows, demo, signup, may, onConnected, onEdit, onHealth, onMain, onLeave }) {
  const real = useConnect({ signup, may, onDone: onConnected });
  const [trying, setTrying] = useState(false);
  const { connect, can, off, busy, error } = demo ? { connect: () => setTrying(true), can: may } : real;
  const columns = [
    // the one Meta id shown: each number has its own, the account's can be shared by several
    { key: "phoneId", label: "Number ID", value: (n) => n.phoneNumberId, render: (n) => <Box component="span" sx={{ color: "text.secondary", whiteSpace: "nowrap" }}>{n.phoneNumberId}</Box> },
    {
      key: "phone",
      label: "Mobile number",
      mobile: "title",
      value: (n) => n.phone,
      render: (n) => (
        <Stack direction="row" sx={{ alignItems: "center", gap: 1, whiteSpace: "nowrap", fontWeight: 500 }}>
          {prettyPhone(n.phone)}
          {rows.length > 1 && n === rows[0] && <Chip size="small" color="info" label="Main" />}
        </Stack>
      ),
    },
    { key: "name", label: "Name", value: (n) => n.name || "—" },
    { key: "status", label: "Status", value: (n) => numberStatus(n).label, render: (n) => <Chip size="small" {...numberStatus(n)} /> },
    {
      key: "health",
      label: "Health",
      sortable: false,
      render: (n) =>
        n.ready && !n.lost ? (
          <Button size="small" variant="outlined" startIcon={<HeartPulse />} onClick={() => onHealth(n)} aria-label={`Check status of ${prettyPhone(n.phone)}`}>
            Check
          </Button>
        ) : (
          "—"
        ),
    },
    { key: "quality", label: "Quality", value: (n) => QUALITY[n.quality] || "Not rated" },
    { key: "limit", label: "Daily limit", value: (n) => limitText(n.limit) || "—" },
    { key: "connected", label: "Connected on", value: (n) => n.connectedAt, render: (n) => <Box component="span" title={n.connectedBy ? `By ${n.connectedBy}` : undefined} sx={{ whiteSpace: "nowrap" }}>{fmtDate(n.connectedAt)}</Box> },
  ].map((c) => ({ ...c, sortable: false })); // a few rows, in our order; the arrows would take the room of a column
  return (
    <>
      {error && <Alert severity="error" sx={{ mb: 1.5 }}>{error}</Alert>}
      {trying && <DemoConnect onClose={() => setTrying(false)} onDone={onConnected} />}
      <DataTable
        key="numbers"
        rows={rows}
        columns={columns}
        getRowId={(n) => n.id}
        minWidth={980}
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
                <Tooltip title="Edit">
                  <IconButton size="small" aria-label={`Edit ${prettyPhone(n.phone)}`} onClick={() => onEdit(n)}>
                    <Pencil size={16} />
                  </IconButton>
                </Tooltip>
              )}
              {!n.lost && n.ready && n !== rows[0] && (
                <Tooltip title="Make main">
                  <IconButton size="small" aria-label={`Make ${prettyPhone(n.phone)} the main number`} onClick={() => onMain(n)}>
                    <Star size={16} />
                  </IconButton>
                </Tooltip>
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
  const isDemo = useDemo();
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
  const [viewing, setViewing] = useState(null);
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
  const first = !works ? (
    <Connect signup={data.signup} may={may("whatsapp.update")} lost={Boolean(account?.lost)} demo={isDemo && !account} onDone={tab === "number" ? load : async () => (await load(), navigate("/dashboard/whatsapp?tab=number"))} />
  ) : tab === "messages" && !account.ready ? (
    <Finish account={account} may={may("whatsapp.update")} onDone={load} />
  ) : null;
  if (first && !(isDemo && tab === "messages")) return first;
  if (tab === "messages") {
    if (!first) return <Chats me={me} canSend={may("messages.create")} />;
    // what has to be done first, and below it how chats will look
    return (
      <Box className="flush" sx={{ display: "flex", flexDirection: "column", minHeight: "100%" }}>
        <Box sx={{ p: "10px" }}>{first}</Box>
        <Box sx={{ flex: "1 0 460px", height: 460, borderTop: 1, borderColor: "divider" }}>
          <Chats me={me} canSend={may("messages.create")} example />
        </Box>
      </Box>
    );
  }

  const openTemplates = (to) => navigate(`/dashboard/whatsapp?tab=${to}`);
  const sentToMeta = async () => {
    if (tab === "library") openTemplates("templates");
    else await loadList();
    notify("Sent to Meta. Its status shows here", "success");
  };
  const rows = lists[list];
  const listError = listFailed.list === list && listFailed.message;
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
  // another dialog in place of the one that shows a template
  const instead = (open, what) => {
    setViewing(null);
    open(what);
  };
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
        <Numbers rows={accounts} demo={demoJoined()} signup={data.signup} may={may("whatsapp.update")} onConnected={load} onEdit={setEditing} onHealth={setChecking} onMain={makeMain} onLeave={leave} />
      ) : tab === "spend" ? (
        <Spend />
      ) : tab === "library" ? (
        <TemplateLibrary numbers={accounts.filter((n) => !n.lost)} languages={data.languages} onStart={setMaking} onDone={sentToMeta} />
      ) : (
        <>
          {listError && <Alert severity="error" sx={{ mb: 1.5 }}>{listError}</Alert>}
          {tab === "templates" && rows?.missing.length > 0 && <Alert severity="warning" sx={{ mb: 1.5 }}>{`Meta did not give the templates of ${rows.missing.map(prettyPhone).join(", ")}. They show here once it does.`}</Alert>}
          {!rows ? (
            !listError && <LoadingState />
          ) : tab === "auto" && !data.automation ? (
            <Panel
              title="Automation is in the Boost Up and Grow plans"
              hint="Every new lead gets your WhatsApp message by itself, the moment it is added."
              action={me.isOwner && <Button variant="contained" onClick={() => navigate("/dashboard/plan")}>See plans</Button>}
            />
          ) : tab === "auto" ? (
            <Stack spacing={2}>
              {["welcome", "followUp"].map((which) => (
                <AutoMessage key={which} which={which} templates={rows.templates.filter((t) => t.main)} sources={data.sources} setting={account[which]} ready={account.ready} onMake={may("templates.create") ? setMaking : null} onDone={load} />
              ))}
            </Stack>
          ) : (
            <Templates rows={rows.templates} many={accounts.length > 1} onNew={may("templates.create") ? setMaking : null} onView={setViewing} onSend={account.ready && may("messages.create") ? setSending : null} onDelete={may("templates.delete") ? removeTemplate : null} />
          )}
        </>
      )}

      {editing && <ProfileDialog number={editing} onClose={() => setEditing(null)} onDone={() => (load(), notify("Saved. WhatsApp can take a few minutes to show it", "success"))} />}
      {checking && <HealthDialog number={checking} onClose={() => setChecking(null)} />}
      {making && (
        <TemplateDialog
          start={making}
          numbers={accounts.filter((n) => !n.lost)}
          categories={data.categories}
          languages={data.languages}
          onClose={() => setMaking(null)}
          onDone={sentToMeta}
          onLibrary={() => {
            setMaking(null);
            openTemplates("library");
          }}
        />
      )}
      {viewing && (
        <TemplateView
          template={viewing}
          number={accounts.find((n) => n.id === viewing.numberId)}
          many={accounts.length > 1}
          onClose={() => setViewing(null)}
          onEdit={may("templates.create") ? () => instead(setMaking, editOf(viewing)) : null}
          onCopy={may("templates.create") ? () => instead(setMaking, copyOf(viewing)) : null}
          onSend={account.ready && may("messages.create") && viewing.status === "APPROVED" && !viewing.cannotSend ? () => instead(setSending, viewing) : null}
        />
      )}
      {sending && <SendDialog template={sending} onClose={() => setSending(null)} onDone={() => notify("Message sent", "success")} />}
    </Box>
  );
}
