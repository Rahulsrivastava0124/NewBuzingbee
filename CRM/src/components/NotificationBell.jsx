import { useCallback, useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import Badge from "@mui/material/Badge";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Divider from "@mui/material/Divider";
import IconButton from "@mui/material/IconButton";
import ListItemButton from "@mui/material/ListItemButton";
import Popover from "@mui/material/Popover";
import Stack from "@mui/material/Stack";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import { AnimatePresence, motion } from "motion/react";
import { Bell, CalendarCheck, CheckCheck, CreditCard, MessagesSquare, PhoneCall, Smartphone, Target, UserRoundPlus } from "lucide-react";
import { FaMeta } from "react-icons/fa6";
import { crmAPI } from "../services/api";
import { CHOSEN } from "../theme";
import { fmtDate } from "../utils/format";
import { WhatsAppIcon } from "./common";
import { useFeedback } from "./Feedback";

const POLL_MS = 60 * 1000;
const ICON = {
  lead: <Target size={17} />,
  task: <PhoneCall size={17} />,
  leave: <CalendarCheck size={17} />,
  plan: <CreditCard size={17} />,
  whatsapp: <WhatsAppIcon size={17} />,
  leadAds: <FaMeta size={17} />,
  followUps: <PhoneCall size={17} />,
  unassigned: <UserRoundPlus size={17} />,
  chats: <MessagesSquare size={17} />,
  phones: <Smartphone size={17} />,
};

const since = (at) => {
  const minutes = Math.floor((Date.now() - new Date(at)) / 60000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} ${hours === 1 ? "hour" : "hours"} ago`;
  const days = Math.floor(hours / 24);
  return days === 1 ? "Yesterday" : days < 7 ? `${days} days ago` : fmtDate(at);
};

function Row({ icon, title, text, when, fresh, onClick }) {
  return (
    <ListItemButton component="button" onClick={onClick} sx={{ width: "100%", gap: 1.5, px: 2, py: 1.25, textAlign: "left", alignItems: "flex-start" }}>
      <Box sx={{ width: 32, height: 32, flexShrink: 0, display: "grid", placeItems: "center", borderRadius: 1, bgcolor: fresh ? CHOSEN.bg : "action.hover", color: fresh ? CHOSEN.text : "text.secondary" }}>
        {icon}
      </Box>
      <Box sx={{ flex: 1, minWidth: 0, alignSelf: "center" }}>
        <Typography sx={{ fontSize: 14, lineHeight: 1.4, fontWeight: text ? 500 : 400 }}>{title}</Typography>
        {text && <Typography color="text.secondary" sx={{ fontSize: 13, lineHeight: 1.4, overflowWrap: "anywhere" }}>{text}</Typography>}
        {when && <Typography color="text.secondary" sx={{ fontSize: 12, lineHeight: 1.5 }}>{when}</Typography>}
      </Box>
      {fresh && <Box role="img" aria-label="New" sx={{ width: 8, height: 8, mt: 0.75, flexShrink: 0, borderRadius: "50%", bgcolor: "error.main" }} />}
    </ListItemButton>
  );
}
const Heading = ({ children }) => <Typography color="text.secondary" sx={{ px: 2, pt: 1.25, pb: 0.25, fontSize: 13 }}>{children}</Typography>;

// The bell in the header. What is in it goes by the person's role; the server decides
// (Backend/services/notices.js). The number counts what is new; a dot says something waits.
export default function NotificationBell() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { notify } = useFeedback();
  const [anchor, setAnchor] = useState(null);
  const [{ notices, waiting }, setData] = useState({ notices: [], waiting: [] });
  const newest = useRef(null); // the latest one this page knows of; null until the first answer

  const cleared = useRef(new Set()); // ids taken off here: an answer already on its way may still have them

  const load = useCallback(
    () =>
      crmAPI
        .notices()
        .then((data) => {
          const before = newest.current;
          if (!before || data.notices[0]?.at > before) newest.current = data.notices[0]?.at || "";
          setData({ ...data, notices: data.notices.filter((n) => !cleared.current.has(n.id)) });
          const came = before === null ? [] : data.notices.filter((n) => !n.read && n.at > before);
          if (came.length) notify(came.length === 1 ? [came[0].title, came[0].body].filter(Boolean).join(": ") : `${came.length} new notifications`);
        })
        .catch(() => {}), // the list it has stays; the next look is in a minute
    [notify],
  );

  // on every page change (what was done there may be off the list), each minute, and on coming back to the tab
  useEffect(() => {
    load();
    const look = () => document.visibilityState === "visible" && load();
    const timer = setInterval(look, POLL_MS);
    document.addEventListener("visibilitychange", look);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", look);
    };
  }, [load, pathname]);

  const unread = notices.filter((n) => !n.read).length;
  const open = (e) => {
    setAnchor(e.currentTarget);
    if (unread) crmAPI.readNotices(notices[0].at).catch(() => {});
  };
  // the red dots stay while it is open, so the new ones can be told apart
  const close = () => {
    setAnchor(null);
    setData((d) => ({ ...d, notices: d.notices.map((n) => ({ ...n, read: true })) }));
  };
  const go = (to) => {
    close();
    navigate(to);
  };
  const clear = (gone, which) => {
    gone.forEach((n) => cleared.current.add(n.id));
    setData((d) => ({ ...d, notices: d.notices.filter((n) => !cleared.current.has(n.id)) }));
    crmAPI.clearNotices(which).catch(() => {});
  };
  // opened, so done with: it goes off the list
  const openNotice = (n) => {
    clear([n], { id: n.id });
    if (n.lead) go(`/dashboard/crm/leads?lead=${n.lead}`);
  };
  const label = unread ? `Notifications, ${unread} new` : waiting.length ? `Notifications, ${waiting.length} waiting` : "Notifications";

  return (
    <>
      <Tooltip title="Notifications">
        <IconButton onClick={open} aria-label={label} aria-haspopup="dialog" aria-expanded={Boolean(anchor)} sx={{ width: 44, height: 44 }}>
          <Badge color="error" badgeContent={unread || null} max={99} variant={!unread && waiting.length ? "dot" : "standard"}>
            <Bell size={20} />
          </Badge>
        </IconButton>
      </Tooltip>
      <Popover
        open={Boolean(anchor)}
        anchorEl={anchor}
        onClose={close}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
        transformOrigin={{ vertical: "top", horizontal: "right" }}
        slotProps={{ paper: { role: "dialog", "aria-label": "Notifications", sx: { width: 380, maxWidth: "calc(100vw - 24px)", mt: 0.5 } } }}
      >
        <Stack direction="row" sx={{ px: 2, height: 48, alignItems: "center", justifyContent: "space-between" }}>
          <Typography sx={{ fontSize: 16, fontWeight: 500 }}>Notifications</Typography>
          {notices.length > 0 && (
            <Button size="small" color="inherit" onClick={() => clear(notices, { upTo: notices[0].at })} sx={{ mr: -1, color: "text.secondary" }}>
              Clear all
            </Button>
          )}
        </Stack>
        <Divider />
        <Box sx={{ maxHeight: "min(480px, calc(100dvh - 160px))", overflowY: "auto", pb: 0.5 }}>
          {!notices.length && !waiting.length && (
            <Stack spacing={1} sx={{ py: 5, alignItems: "center", color: "text.secondary" }}>
              <CheckCheck size={26} />
              <Typography sx={{ fontSize: 14 }}>Nothing new</Typography>
            </Stack>
          )}
          {waiting.length > 0 && <Heading>To do</Heading>}
          {waiting.map((w) => (
            <Row key={w.key} icon={ICON[w.key.split(":")[0]]} title={w.text} onClick={() => go(w.to)} />
          ))}
          {waiting.length > 0 && notices.length > 0 && <Divider sx={{ mt: 0.5 }} />}
          {notices.length > 0 && <Heading>Latest</Heading>}
          <AnimatePresence initial={false}>
            {notices.map((n) => (
              <Box component={motion.div} key={n.id} initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0, x: 60 }} transition={{ duration: 0.22 }} sx={{ overflow: "hidden" }}>
                <Row icon={ICON[n.type] || <Bell size={17} />} title={n.title} text={n.body} when={since(n.at)} fresh={!n.read} onClick={() => openNotice(n)} />
              </Box>
            ))}
          </AnimatePresence>
        </Box>
      </Popover>
    </>
  );
}
