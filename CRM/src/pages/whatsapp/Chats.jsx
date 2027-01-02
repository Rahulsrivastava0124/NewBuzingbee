import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import ButtonBase from "@mui/material/ButtonBase";
import IconButton from "@mui/material/IconButton";
import InputAdornment from "@mui/material/InputAdornment";
import Stack from "@mui/material/Stack";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import { ArrowLeft, Check, CheckCheck, CircleAlert, MessageCirclePlus, MessagesSquare, Paperclip, Plus, Search, Send, SquareMousePointer, UserRound, X } from "lucide-react";
import TextField from "../../components/TextField";
import { crmAPI, hasAccess } from "../../services/api";
import { useKeepFresh } from "../../services/useKeepFresh";
import { LoadingState } from "../../components/common";
import { CHOSEN } from "../../theme";
import { fmtDate } from "../../utils/format";
import useDemo from "../../utils/useDemo";
import { prettyPhone } from "../crm/labels";
import ChatFile from "./ChatFile";
import { DEMO_CHATS, demoChat } from "./demoChats";
import { demoJoined } from "./demoWhatsapp";
import SendDialog from "./SendDialog";
import { MESSAGE_STATUS, messageText } from "./words";

const numberOf = (phone) => (/^\d+$/.test(phone) ? prettyPhone(phone) : "Number hidden"); // Meta's id for someone who hides it
const dayOf = (at) => {
  const day = new Date(at).toDateString();
  if (day === new Date().toDateString()) return "Today";
  return day === new Date(Date.now() - 86400000).toDateString() ? "Yesterday" : fmtDate(at);
};
const timeOf = (at) => new Date(at).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });

const FILE_TYPES = ["image/jpeg", "image/png", "application/pdf"];
const MAX_CAPTION = 1024;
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
        <Typography noWrap sx={{ fontSize: 15, fontWeight: 500 }}>{c.name || numberOf(c.phone)}</Typography>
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
    <Box sx={{ alignSelf: mine ? "flex-end" : "flex-start", maxWidth: { xs: "86%", md: "68%" }, px: 1.5, py: 1, borderRadius: 1, bgcolor: mine ? "var(--chat-mine)" : "var(--chat-theirs)" }}>
      {m.file && <ChatFile id={m.id} file={m.file} />}
      {/* with a file, what is written is only the words under it */}
      {(!m.file || /^\[\w+\] /.test(m.text)) && (
        <Typography sx={{ fontSize: 14.5, whiteSpace: "pre-wrap", overflowWrap: "anywhere", mt: m.file ? 0.75 : 0 }}>{m.file ? m.text.replace(/^\[\w+\] /, "") : messageText(m.text)}</Typography>
      )}
      {m.options?.map((o) => (
        <Typography key={o} sx={{ mt: 0.5, py: 0.5, borderRadius: 0.75, bgcolor: "var(--chat-theirs)", color: "var(--sky)", fontSize: 14, textAlign: "center", minWidth: 200 }}>
          {o}
        </Typography>
      ))}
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
  const [file, setFile] = useState(null);
  const [options, setOptions] = useState(null); // answers to press under the message; null: none
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const picker = useRef(null);
  const attach = (picked) => {
    if (!picked) return;
    const max = picked.type === "application/pdf" ? 16 : 5;
    if (!FILE_TYPES.includes(picked.type)) return setError("Only a JPG or PNG photo, or a PDF, can be sent");
    if (picked.size > max * 1024 * 1024) return setError(`${max === 16 ? "A PDF" : "A photo"} must be ${max} MB or smaller`);
    setError("");
    setFile(picked);
  };
  const ready = file ? text.trim().length <= MAX_CAPTION : Boolean(text.trim()) && (!options || (options.every((o) => o.trim()) && text.trim().length <= MAX_CAPTION));
  const putOption = (i, value) => setOptions(options.map((o, at) => (at === i ? value : o)));
  if (!open)
    return (
      <Stack direction={{ xs: "column", sm: "row" }} sx={{ alignItems: { sm: "center" }, justifyContent: "space-between", gap: 1.5 }}>
        <Typography color="textSecondary" sx={{ fontSize: 14 }}>You can type here for 24 hours after they write to you. To write now, send a template.</Typography>
        <Button variant="contained" onClick={onTemplate} sx={{ flexShrink: 0 }}>Send a template</Button>
      </Stack>
    );
  const send = async () => {
    if (busy || !ready) return;
    setBusy(true);
    setError("");
    try {
      let body = { phone, text, ...(options && { options }) };
      if (file) {
        body = new FormData();
        for (const [key, value] of Object.entries({ phone, text, file })) body.append(key, value);
      }
      await crmAPI.sendWhatsApp(body);
      setText("");
      setFile(null);
      setOptions(null);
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
      {options && (
        <Box sx={{ display: "grid", gridTemplateColumns: { xs: "minmax(0, 1fr)", sm: "repeat(2, minmax(0, 1fr))" }, gap: 1, mb: 1, maxHeight: "40dvh", overflowY: "auto", pt: 0.75 }}>
          {options.map((o, i) => (
            <Stack key={i} direction="row" sx={{ alignItems: "center", gap: 0.5 }}>
              <TextField
                size="small"
                fullWidth
                autoFocus={i === options.length - 1}
                label={`Button ${i + 1}`}
                helperText={i === 0 ? "What they can answer with, 20 letters at most. More than 3 show as a list" : undefined}
                value={o}
                onChange={(e) => putOption(i, e.target.value)}
                slotProps={{ htmlInput: { maxLength: 20 } }}
              />
              <IconButton size="small" onClick={() => setOptions(options.length > 1 ? options.filter((_, at) => at !== i) : null)} disabled={busy} aria-label={`Remove button ${i + 1}`}>
                <X size={16} />
              </IconButton>
            </Stack>
          ))}
          {options.length < 10 && (
            <Button startIcon={<Plus size={16} />} onClick={() => setOptions([...options, ""])} disabled={busy} sx={{ justifySelf: "start" }}>
              Add button
            </Button>
          )}
        </Box>
      )}
      {file && (
        <Stack direction="row" sx={{ alignItems: "center", gap: 1, mb: 1, pl: 1.25, pr: 0.5, py: 0.25, borderRadius: 1, bgcolor: "action.hover" }}>
          <Paperclip size={16} style={{ flexShrink: 0 }} />
          <Typography noWrap sx={{ flex: 1, minWidth: 0, fontSize: 14 }}>{file.name}</Typography>
          <IconButton size="small" onClick={() => setFile(null)} disabled={busy} aria-label="Remove the file">
            <X size={16} />
          </IconButton>
        </Stack>
      )}
      <Stack component="form" direction="row" onSubmit={(e) => (e.preventDefault(), send())} sx={{ alignItems: "flex-end", gap: 1 }}>
        <input
          ref={picker}
          type="file"
          accept={FILE_TYPES.join()}
          hidden
          onChange={(e) => {
            attach(e.target.files[0]);
            e.target.value = ""; // the same file can be picked again
          }}
        />
        <Tooltip title="Photo or PDF">
          <IconButton onClick={() => picker.current.click()} disabled={busy || Boolean(options)} aria-label="Attach a photo or PDF" sx={{ width: 40, height: 40 }}>
            <Paperclip size={20} />
          </IconButton>
        </Tooltip>
        <Tooltip title="Buttons to answer with">
          <IconButton onClick={() => setOptions(options ? null : [""])} disabled={busy || Boolean(file)} aria-label="Add buttons to answer with" aria-pressed={Boolean(options)} sx={{ width: 40, height: 40 }}>
            <SquareMousePointer size={20} />
          </IconButton>
        </Tooltip>
        <TextField
          multiline
          maxRows={5}
          size="small"
          fullWidth
          autoFocus={window.matchMedia("(pointer: fine)").matches} // on a phone the keyboard would hide the chat
          placeholder={file ? "Add a caption" : "Write a message"}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            // Enter also picks a word when typing Hindi: not sent then
            if (e.key !== "Enter" || e.shiftKey || e.nativeEvent.isComposing) return;
            e.preventDefault();
            send();
          }}
          slotProps={{ htmlInput: { maxLength: file || options ? MAX_CAPTION : 4096, "aria-label": "Write a message" } }}
        />
        <Button type="submit" variant="contained" startIcon={<Send />} disabled={busy || !ready} sx={{ flexShrink: 0, height: 40 }}>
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
  const isDemo = useDemo();
  const example = isDemo && demoChat(phone);
  const demo = !demoJoined() && example; // only to read, until the example number is connected
  const load = useCallback(() => (demo ? Promise.resolve(demo) : crmAPI.chat(phone)).then((c) => (setChat(c), setError("")), (e) => setError(e.message)), [phone, demo]);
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
          <Typography component="h2" noWrap sx={{ fontSize: 16, fontWeight: 500 }}>{name}</Typography>
          {!example && (chat?.name || chat?.number) && (
            <Typography noWrap color="textSecondary" sx={{ fontSize: 13 }}>
              {[chat.name && numberOf(phone), chat.number && `Wrote to ${prettyPhone(chat.number)}`].filter(Boolean).join(", ")}
            </Typography>
          )}
        </Box>
        {(example || demoJoined()) && <Chip size="small" label="Example" />}
        {chat?.lead && canOpenLead && (
          <Button component={Link} to={`/dashboard/crm/leads/${chat.lead}`} variant="outlined" startIcon={<UserRound />}>
            Open lead
          </Button>
        )}
      </Stack>
      {error && <Alert severity="error" sx={{ m: 1.5 }}>{error}</Alert>}
      {/* column-reverse: the browser itself keeps it at the newest message */}
      <Box tabIndex={0} role="log" aria-label={`Chat with ${name}`} sx={{ flex: 1, minHeight: 0, overflowY: "auto", display: "flex", flexDirection: "column-reverse", bgcolor: "var(--chat)" }}>
        <Stack sx={{ gap: 0.75, p: { xs: 1.5, md: 2 }, mb: "auto" }}>
          {!chat && !error && <LoadingState text="Loading chat..." />}
          {chat?.messages.map((m, i, all) => {
            const day = dayOf(m.at);
            return (
              <Box key={m.id} sx={{ display: "contents" }}>
                {day !== (i > 0 && dayOf(all[i - 1].at)) && (
                  <Typography color="textSecondary" sx={{ alignSelf: "center", my: 1, px: 1.25, py: 0.25, borderRadius: 0.75, bgcolor: "var(--chat-theirs)", fontSize: 12.5 }}>{day}</Typography>
                )}
                <Message message={m} />
              </Box>
            );
          })}
        </Stack>
      </Box>
      {chat && canSend && (
        <Box sx={{ p: 1.5, bgcolor: "background.paper", borderTop: 1, borderColor: "divider" }}>
          {demo ? (
            <Typography color="textSecondary" sx={{ fontSize: 14, textAlign: "center" }}>This is an example, so nothing can be sent. You reply to real customers here.</Typography>
          ) : (
            <Composer phone={phone} open={Boolean(chat.openUntil)} onTemplate={() => setChoosing(true)} onSent={sent} />
          )}
        </Box>
      )}
      {choosing && <SendDialog to={{ phone, name }} onClose={() => setChoosing(false)} onDone={sent} />}
    </>
  );
}

// As WhatsApp Web: everyone on the left, one chat on the right. On a phone one of the two.
// example: the demo company with no number connected, so only the example chats
export default function Chats({ me, canSend, example }) {
  const [params, setParams] = useSearchParams();
  const phone = params.get("chat");
  const [chats, setChats] = useState(null);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [starting, setStarting] = useState(false);
  const load = useCallback(() => (example ? Promise.resolve({ chats: [] }) : crmAPI.chats()).then((r) => (setChats(r.chats), setError("")), (e) => setError(e.message)), [example]);
  useEffect(() => {
    load();
  }, [load]);
  useKeepFresh(load, 8000);
  const open = (to) => setParams(to ? { tab: "messages", chat: to } : { tab: "messages" });

  const words = search.trim().toLowerCase();
  const digits = words.replace(/\D/g, "");
  const isDemo = useDemo();
  const demo = isDemo && chats?.length === 0;
  const shown = (demo ? DEMO_CHATS : chats || []).filter((c) => !words || c.name.toLowerCase().includes(words) || (digits && c.phone.includes(digits)));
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
          {canSend && !example && (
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
          {chats && !shown.length && <Typography color="textSecondary" sx={{ p: 3, textAlign: "center", fontSize: 14 }}>{words ? "Nobody by that name or number" : "No chats yet. Replies from customers come here."}</Typography>}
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
