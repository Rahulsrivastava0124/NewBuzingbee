import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import Badge from "@mui/material/Badge";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Divider from "@mui/material/Divider";
import IconButton from "@mui/material/IconButton";
import List from "@mui/material/List";
import ListItemButton from "@mui/material/ListItemButton";
import Popover from "@mui/material/Popover";
import Stack from "@mui/material/Stack";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import { Bell, CheckCheck, X } from "lucide-react";
import { financeAPI } from "../services/api";
import { dueLabel, fmtDate, money } from "../pages/finance/format";

const POLL_MS = 5 * 60 * 1000;

// whole rupees read faster in a short list: ₹17,000 not ₹17,000.00
const short = (n) => money(n).replace(/\.00$/, "");

// Cleared notifications are remembered in this browser. The key includes what the
// notification says, so it comes back when that changes (a part payment, more enquiries).
const CLEARED_KEY = "notifications.cleared";
const readCleared = () => {
  try {
    return new Set(JSON.parse(localStorage.getItem(CLEARED_KEY) || "[]"));
  } catch {
    return new Set();
  }
};
const invoiceKey = (i) => `inv:${i.invoiceId}:${i.balance}:${String(i.dueDate).slice(0, 10)}`;

// a small x on each row clears just that one
function ClearButton({ onClear, label }) {
  return (
    <Tooltip title="Clear">
      <IconButton
        size="small"
        aria-label={`Clear ${label}`}
        className="clear-one"
        onClick={(e) => {
          e.stopPropagation();
          onClear();
        }}
        sx={{ ml: -0.5, color: "text.disabled", opacity: { md: 0 }, "&:hover": { color: "text.primary" } }}
      >
        <X size={15} />
      </IconButton>
    </Tooltip>
  );
}
// rows show their clear button on hover (always on touch screens)
const rowSx = { py: 0.75, gap: 1.5, "&:hover .clear-one, & .clear-one:focus-visible": { opacity: 1 } };

// Bell in the top bar: overdue invoices, invoices due soon, unread enquiries and support requests.
export default function NotificationBell({ newEnquiries = 0, newSupport = 0, showInvoices = false }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [anchor, setAnchor] = useState(null);
  const [data, setData] = useState(null);
  const [cleared, setCleared] = useState(readCleared);
  const clear = (keys) =>
    setCleared((prev) => {
      const next = new Set([...prev, ...keys]);
      // keep the list short: only what is still being shown matters
      localStorage.setItem(CLEARED_KEY, JSON.stringify([...next].slice(-200)));
      return next;
    });

  // Refresh on every navigation (a payment or edit changes what is due) and
  // on a timer so a long-open tab stays current.
  useEffect(() => {
    // invoice reminders belong to Finance; without it the bell only counts enquiries
    if (!showInvoices) return undefined;
    let cancelled = false;
    const fetchNotifications = () =>
      financeAPI
        .notifications({ days: 7 })
        .then((result) => {
          if (!cancelled) setData(result);
        })
        .catch(() => {
          // keep the previous list; the bell is best-effort
        });

    fetchNotifications();
    const timer = setInterval(fetchNotifications, POLL_MS);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [location.pathname, showInvoices]);

  const invoices = showInvoices ? data : null; // ignore a list fetched before Finance was hidden
  const overdue = invoices?.overdue || [];
  const dueSoon = invoices?.dueSoon || [];
  const messages = [
    { key: `enq:${newEnquiries}`, n: newEnquiries, text: `new enquir${newEnquiries === 1 ? "y" : "ies"}`, to: "/dashboard/enquiries" },
    { key: `support:${newSupport}`, n: newSupport, text: `support request${newSupport === 1 ? "" : "s"}`, to: "/dashboard/enquiries?from=support" },
  ].filter((m) => m.n > 0 && !cleared.has(m.key));
  // overdue first, then due this week; cleared ones stay hidden
  const items = [
    ...overdue.map((i) => ({ ...i, overdue: true })),
    ...dueSoon.map((i) => ({ ...i, overdue: false })),
  ].filter((i) => !cleared.has(invoiceKey(i)));
  const total = items.length + messages.reduce((sum, m) => sum + m.n, 0);
  const clearAll = () => clear([...items.map(invoiceKey), ...messages.map((m) => m.key)]);

  // key: the notification opened, which then goes off the list
  const go = (to, key) => {
    if (key) clear([key]);
    setAnchor(null);
    navigate(to);
  };

  // one short line per invoice: who, how much, and how late (details are a click away)
  const renderInvoice = (item) => (
    <ListItemButton
      key={item.invoiceId}
      title={`${item.number} · due ${fmtDate(item.dueDate)}`}
      onClick={() => go(`/dashboard/finance/invoices/${item.invoiceId}`, invoiceKey(item))}
      sx={rowSx}
    >
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography noWrap sx={{ fontSize: 14, fontWeight: 500 }}>
          {item.client}
        </Typography>
        <Typography sx={{ fontSize: 12, color: item.overdue ? "error.main" : "text.secondary" }}>
          {dueLabel(item.dueDate)}
        </Typography>
      </Box>
      <Typography sx={{ fontSize: 14, fontWeight: 600, fontVariantNumeric: "tabular-nums" }}>{short(item.balance)}</Typography>
      <ClearButton label={item.client} onClear={() => clear([invoiceKey(item)])} />
    </ListItemButton>
  );

  return (
    <>
      <Tooltip title={total ? `${total} notification${total === 1 ? "" : "s"}` : "No notifications"}>
        <IconButton aria-label="Notifications" onClick={(e) => setAnchor(e.currentTarget)}>
          <Badge color="error" badgeContent={total} max={99}>
            <Bell />
          </Badge>
        </IconButton>
      </Tooltip>

      <Popover
        open={Boolean(anchor)}
        anchorEl={anchor}
        onClose={() => setAnchor(null)}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
        transformOrigin={{ vertical: "top", horizontal: "right" }}
        slotProps={{ paper: { sx: { width: 340, maxWidth: "calc(100vw - 24px)" } } }}
      >
        <Stack
          direction="row"
          sx={{ px: 2, py: 1.5, justifyContent: "space-between", alignItems: "center" }}
        >
          <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
            Notifications
          </Typography>
          {total > 0 && (
            <Button size="small" color="inherit" onClick={clearAll} sx={{ color: "text.secondary", fontWeight: 500, minWidth: 0 }}>
              Clear all
            </Button>
          )}
        </Stack>
        <Divider />

        <Box sx={{ maxHeight: 440, overflowY: "auto" }}>
          {total === 0 ? (
            <Stack spacing={1} sx={{ py: 5, alignItems: "center", color: "text.secondary" }}>
              <CheckCheck size={28} />
              <Typography>You&apos;re all caught up</Typography>
            </Stack>
          ) : (
            <List dense disablePadding sx={{ py: 0.5 }}>
              {items.map(renderInvoice)}
              {messages.map((m) => (
                <ListItemButton key={m.key} onClick={() => go(m.to, m.key)} sx={rowSx}>
                  <Typography sx={{ flex: 1, fontSize: 14, fontWeight: 500 }}>
                    {m.n} {m.text}
                  </Typography>
                  <ClearButton label={m.text} onClear={() => clear([m.key])} />
                </ListItemButton>
              ))}
            </List>
          )}
        </Box>

        {showInvoices && (
          <>
            <Divider />
            <Box sx={{ p: 1, textAlign: "center" }}>
              <Button size="small" onClick={() => go("/dashboard/finance/invoices")}>
                View all invoices
              </Button>
            </Box>
          </>
        )}
      </Popover>
    </>
  );
}
