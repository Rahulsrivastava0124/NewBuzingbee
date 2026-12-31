import { useCallback, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import ButtonBase from "@mui/material/ButtonBase";
import IconButton from "@mui/material/IconButton";
import InputAdornment from "@mui/material/InputAdornment";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import { ArrowLeft, Check, CheckCheck, CircleAlert, MessageCirclePlus, MessagesSquare, Search, Send, UserRound } from "lucide-react";
import { crmAPI, hasAccess } from "../../services/api";
import { useKeepFresh } from "../../services/useKeepFresh";
import { LoadingState } from "../../components/common";
import { CHOSEN } from "../../theme";
import { fmtDate } from "../../utils/format";
import { prettyPhone } from "../crm/labels";
import SendDialog from "./SendDialog";
import { MESSAGE_STATUS, messageText } from "./words";

const numberOf = (phone) => (/^\d+$/.test(phone) ? prettyPhone(phone) : "Number hidden"); // Meta's id for someone who hides it
const dayOf = (at) => {
  const day = new Date(at).toDateString();
  if (day === new Date().toDateString()) return "Today";
  return day === new Date(Date.now() - 86400000).toDateString() ? "Yesterday" : fmtDate(at);
};
const timeOf = (at) => new Date(at).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });

const TICK = { sent: Check, delivered: CheckCheck, read: CheckCheck, failed: CircleAlert };
function Tick({ status }) {
  const Icon = TICK[status];
  if (!Icon) return null;
  return (
    <Box component="span" title={MESSAGE_STATUS[status].label} sx={{ display: "inline-flex", color: { read: "info.main", failed: "error.main" }[status] || "text.secondary" }}>
      <Icon size={15} aria-label={MESSAGE_STATUS[status].label} />
    </Box>
  );
}

function ChatRow({ chat: c, open, onOpen }) {
  const waiting = c.direction === "in"; // they wrote last
  const day = dayOf(c.at);
  return (
    <ButtonBase
      onClick={onOpen}
      aria-current={open || undefined}
      sx={{ display: "block", width: "100%", textAlign: "left", px: 2, py: 1.25, borderBottom: 1, borderColor: "divider", bgcolor: open ? CHOSEN.bg : undefined, "&:hover": { bgcolor: open ? CHOSEN.bg : "action.hover" } }}
    >
      <Stack direction="row" sx={{ alignItems: "baseline", justifyContent: "space-between", gap: 1 }}>
        <Typography noWrap sx={{ fontSize: 15, fontWeight: 600 }}>{c.name || numberOf(c.phone)}</Typography>
        <Typography color="textSecondary" sx={{ flexShrink: 0, fontSize: 12.5 }}>{day === "Today" ? timeOf(c.at) : day}</Typography>
      </Stack>
      <Stack direction="row" sx={{ alignItems: "center", gap: 0.75, minWidth: 0 }}>
        {!waiting && <Tick status={c.status} />}
        <Typography noWrap color={waiting ? "textPrimary" : "textSecondary"} sx={{ flex: 1, fontSize: 14, fontWeight: waiting ? 500 : 400 }}>
          {messageText(c.text)}
        </Typography>
        {waiting && <Box role="img" aria-label="Waiting for your reply" title="Waiting for your reply" sx={{ flexShrink: 0, width: 10, height: 10, borderRadius: "50%", bgcolor: "success.main" }} />}
      </Stack>
    </ButtonBase>
  );
}

function Message({ message: m }) {
  const mine = m.direction === "out";
  return (
    <Box sx={{ alignSelf: mine ? "flex-end" : "flex-start", maxWidth: { xs: "86%", md: "68%" }, px: 1.5, py: 1, borderRadius: 1, bgcolor: mine ? "#d9fdd3" : "#fff" }}>
      <Typography sx={{ fontSize: 14.5, whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{messageText(m.text)}</Typography>
      <Stack direction="row" sx={{ alignItems: "center", justifyContent: "flex-end", gap: 0.5, mt: 0.25 }}>
        <Typography color="textSecondary" sx={{ fontSize: 12 }}>{[mine && m.byName, timeOf(m.at)].filter(Boolean).join(", ")}</Typography>
        {mine && <Tick status={m.status} />}
      </Stack>
      {m.error && <Typography color="error" sx={{ mt: 0.25, fontSize: 13 }}>{`Not sent: ${m.error}`}</Typography>}
    </Box>
  );
}

// Meta takes our own words only for 24 hours after they last wrote; then a template
function Composer({ phone, open, onTemplate, onSent }) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  if (!open)
    return (
      <Stack direction={{ xs: "column", sm: "row" }} sx={{ alignItems: { sm: "center" }, justifyContent: "space-between", gap: 1.5 }}>
        <Typography color="textSecondary" sx={{ fontSize: 14 }}>You can type here for 24 hours after they write to you. To write now, send a template.</Typography>
        <Button variant="contained" onClick={onTemplate} sx={{ flexShrink: 0 }}>Send a template</Button>
      </Stack>
    );
  const send = async () => {
    if (busy || !text.trim()) return;
    setBusy(true);
    setError("");
    try {
      await crmAPI.sendWhatsApp({ phone, text });
      setText("");
      await onSent();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
      {error && <Alert severity="error" sx={{ mb: 1 }}>{error}</Alert>}
      <Stack component="form" direction="row" onSubmit={(e) => (e.preventDefault(), send())} sx={{ alignItems: "flex-end", gap: 1 }}>
        <TextField
          multiline
          maxRows={5}
          size="small"
          fullWidth
          autoFocus={window.matchMedia("(pointer: fine)").matches} // on a phone the keyboard would hide the chat
          placeholder="Write a message"
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            // Enter also picks a word when typing Hindi: not sent then
            if (e.key !== "Enter" || e.shiftKey || e.nativeEvent.isComposing) return;
            e.preventDefault();
            send();
          }}
          slotProps={{ htmlInput: { maxLength: 4096, "aria-label": "Write a message" } }}
        />
        <Button type="submit" variant="contained" startIcon={<Send />} disabled={busy || !text.trim()} sx={{ flexShrink: 0, height: 40 }}>
          Send
        </Button>
      </Stack>
    </>
  );
}

function Conversation({ phone, canSend, canOpenLead, onBack, onSent }) {
  const [chat, setChat] = useState(null);
  const [error, setError] = useState("");
  const [choosing, setChoosing] = useState(false);
  const load = useCallback(() => crmAPI.chat(phone).then((c) => (setChat(c), setError("")), (e) => setError(e.message)), [phone]);
  useEffect(() => {
    load();
  }, [load]);
  useKeepFresh(load, 8000);
  const sent = () => Promise.all([load(), onSent()]);
  const name = chat?.name || numberOf(phone);
  return (
    <>
      <Stack direction="row" sx={{ alignItems: "center", gap: 1, minHeight: 60, px: { xs: 1, md: 2 }, bgcolor: "background.paper", borderBottom: 1, borderColor: "divider" }}>
        <IconButton onClick={onBack} aria-label="Back to all chats" sx={{ display: { md: "none" }, width: 44, height: 44 }}>
          <ArrowLeft size={20} />
        </IconButton>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography component="h2" noWrap sx={{ fontSize: 16, fontWeight: 600 }}>{name}</Typography>
          {(chat?.name || chat?.number) && (
            <Typography noWrap color="textSecondary" sx={{ fontSize: 13 }}>
              {[chat.name && numberOf(phone), chat.number && `Wrote to ${prettyPhone(chat.number)}`].filter(Boolean).join(", ")}
            </Typography>
          )}
        </Box>
        {chat?.lead && canOpenLead && (
          <Button component={Link} to={`/dashboard/crm/leads/${chat.lead}`} variant="outlined" startIcon={<UserRound />}>
            Open lead
          </Button>
        )}
      </Stack>
      {error && <Alert severity="error" sx={{ m: 1.5 }}>{error}</Alert>}
      {/* column-reverse: the browser itself keeps it at the newest message */}
      <Box tabIndex={0} role="log" aria-label={`Chat with ${name}`} sx={{ flex: 1, minHeight: 0, overflowY: "auto", display: "flex", flexDirection: "column-reverse", bgcolor: "#efeae2" }}>
        <Stack sx={{ gap: 0.75, p: { xs: 1.5, md: 2 }, mb: "auto" }}>
          {!chat && !error && <LoadingState text="Loading chat..." />}
          {chat?.messages.map((m, i, all) => {
            const day = dayOf(m.at);
            return (
              <Box key={m.id} sx={{ display: "contents" }}>
                {day !== (i > 0 && dayOf(all[i - 1].at)) && (
                  <Typography color="textSecondary" sx={{ alignSelf: "center", my: 1, px: 1.25, py: 0.25, borderRadius: 0.75, bgcolor: "#fff", fontSize: 12.5 }}>{day}</Typography>
                )}
                <Message message={m} />
              </Box>
            );
          })}
        </Stack>
      </Box>
      {chat && canSend && (
        <Box sx={{ p: 1.5, bgcolor: "background.paper", borderTop: 1, borderColor: "divider" }}>
          <Composer phone={phone} open={Boolean(chat.openUntil)} onTemplate={() => setChoosing(true)} onSent={sent} />
        </Box>
      )}
      {choosing && <SendDialog to={{ phone, name }} onClose={() => setChoosing(false)} onDone={sent} />}
    </>
  );
}

// As WhatsApp Web: everyone on the left, one chat on the right. On a phone one of the two
export default function Chats({ me, canSend }) {
  const [params, setParams] = useSearchParams();
  const phone = params.get("chat");
  const [chats, setChats] = useState(null);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [starting, setStarting] = useState(false);
  const load = useCallback(() => crmAPI.chats().then((r) => (setChats(r.chats), setError("")), (e) => setError(e.message)), []);
  useEffect(() => {
    load();
  }, [load]);
  useKeepFresh(load, 8000);
  const open = (to) => setParams(to ? { tab: "messages", chat: to } : { tab: "messages" });

  const words = search.trim().toLowerCase();
  const digits = words.replace(/\D/g, "");
  const shown = (chats || []).filter((c) => !words || c.name.toLowerCase().includes(words) || (digits && c.phone.includes(digits)));
  const nothing = words ? "Nobody by that name or number" : "No chats yet. Replies from customers come here.";
  return (
    <Box className="flush" sx={{ display: "flex", height: "100%" }}>
      <Stack sx={{ display: { xs: phone ? "none" : "flex", md: "flex" }, width: { xs: "100%", md: 340 }, flexShrink: 0, bgcolor: "background.paper", borderRight: { md: 1 }, borderColor: { md: "divider" } }}>
        <Stack direction="row" sx={{ alignItems: "center", gap: 1, minHeight: 60, px: 1.5, borderBottom: 1, borderColor: "divider" }}>
          <TextField
            size="small"
            fullWidth
            placeholder="Search name or number"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            slotProps={{ htmlInput: { "aria-label": "Search chats" }, input: { startAdornment: <InputAdornment position="start"><Search size={18} /></InputAdornment> } }}
          />
          {canSend && (
            <Tooltip title="New chat">
              <IconButton onClick={() => setStarting(true)} aria-label="New chat" sx={{ width: 40, height: 40 }}>
                <MessageCirclePlus size={20} />
              </IconButton>
            </Tooltip>
          )}
        </Stack>
        {error && <Alert severity="error" sx={{ m: 1.5 }}>{error}</Alert>}
        <Box component="nav" aria-label="Chats" sx={{ flex: 1, minHeight: 0, overflowY: "auto" }}>
          {!chats && !error && <LoadingState text="Loading chats..." />}
          {shown.map((c) => <ChatRow key={c.phone} chat={c} open={c.phone === phone} onOpen={() => open(c.phone)} />)}
          {chats && !shown.length && <Typography color="textSecondary" sx={{ p: 3, textAlign: "center", fontSize: 14 }}>{nothing}</Typography>}
        </Box>
      </Stack>
      <Stack sx={{ display: { xs: phone ? "flex" : "none", md: "flex" }, flex: 1, minWidth: 0 }}>
        {phone ? (
          <Conversation key={phone} phone={phone} canSend={canSend} canOpenLead={hasAccess(me, "leads.read")} onBack={() => open(null)} onSent={load} />
        ) : (
          <Stack sx={{ flex: 1, alignItems: "center", justifyContent: "center", gap: 1, color: "text.secondary" }}>
            <MessagesSquare size={32} />
            <Typography sx={{ fontSize: 14.5 }}>Choose a chat to read and reply</Typography>
          </Stack>
        )}
      </Stack>
      {starting && <SendDialog onClose={() => setStarting(false)} onDone={load} />}
    </Box>
  );
}
