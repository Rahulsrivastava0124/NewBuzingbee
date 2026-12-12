import { useCallback, useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import DialogActions from "@mui/material/DialogActions";
import Checkbox from "@mui/material/Checkbox";
import Divider from "@mui/material/Divider";
import FormControlLabel from "@mui/material/FormControlLabel";
import Grid from "@mui/material/Grid";
import IconButton from "@mui/material/IconButton";
import ListItemIcon from "@mui/material/ListItemIcon";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { financeAPI, settingsAPI } from "../../services/api";
import { useFeedback } from "../../components/Feedback";
import { LoadingState, SummaryCard, stackOnPhone } from "../../components/common";
import DataTable from "../../components/DataTable";
import { Modal, StatusBadge } from "./shared";
import { PAYMENT_METHODS, billingText, dateToApi, fmtDate, isRepeat, methodLabel, money, periodWord, toInputDate } from "./format";
import {
  ArrowLeft,
  Ban,
  Banknote,
  CalendarClock,
  Copy,
  IndianRupee,
  Link2,
  MessageCircle,
  MoreVertical,
  Pencil,
  Printer,
  Receipt,
  Send,
  Trash2,
  Wallet,
} from "lucide-react";
import QRCode from "qrcode";
import BrandMark from "../../components/Brand";
import DateField from "../../components/DateField";
import companyStamp from "../../assets/invoice-stamp.png";

// Public site hosting the legal policies linked from the invoice footer
const SITE_URL = "https://buzingbee.com";

function SumRow({ label, value, strong, color }) {
  return (
    <Stack direction="row" sx={{ justifyContent: "space-between" }}>
      <Typography sx={{ fontWeight: strong ? 700 : 400, fontSize: strong ? 17 : 14 }}>{label}</Typography>
      <Typography
        sx={{
          fontWeight: strong ? 700 : 500,
          fontSize: strong ? 17 : 14,
          color,
        }}
      >
        {value}
      </Typography>
    </Stack>
  );
}

// White card with a small heading, used for each block of the on-screen view
function Section({ title, action, children, sx }) {
  return (
    <Paper sx={{ p: { xs: 2, sm: 2.5 }, ...sx }}>
      <Stack
        direction="row"
        sx={{
          alignItems: "center",
          justifyContent: "space-between",
          mb: 1.5,
          minHeight: 32,
        }}
      >
        <Typography sx={{ fontWeight: 600, fontSize: 16 }}>{title}</Typography>
        {action}
      </Stack>
      {children}
    </Paper>
  );
}

// Label on the left, value on the right
function InfoRow({ label, children }) {
  return (
    <Stack direction="row" spacing={2} sx={{ justifyContent: "space-between", py: 0.75 }}>
      <Typography variant="body2" color="text.secondary" sx={{ flexShrink: 0 }}>
        {label}
      </Typography>
      <Typography
        variant="body2"
        component="div"
        sx={{
          fontWeight: 500,
          textAlign: "right",
          minWidth: 0,
          overflowWrap: "anywhere",
        }}
      >
        {children}
      </Typography>
    </Stack>
  );
}

// Indian mobile as 10 digits for a wa.me link, or "" when it isn't one
const waNumber = (phone) => {
  let d = String(phone || "").replace(/\D/g, "");
  if (d.length === 12 && d.startsWith("91")) d = d.slice(2);
  if (d.length === 11 && d.startsWith("0")) d = d.slice(1);
  return /^[6-9]\d{9}$/.test(d) ? d : "";
};

export default function InvoiceDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { confirm, notify } = useFeedback();
  const [invoice, setInvoice] = useState(null);
  const [payments, setPayments] = useState([]);
  const [payTo, setPayTo] = useState(null);
  const [error, setError] = useState("");
  const [payOpen, setPayOpen] = useState(false);
  const [pay, setPay] = useState({});
  const [saving, setSaving] = useState(false);
  const [payError, setPayError] = useState("");
  const [moreAnchor, setMoreAnchor] = useState(null);
  // "Send invoice": the printable invoice is drawn off screen, turned into a PDF and sent
  const sheetRef = useRef(null);
  const [capturing, setCapturing] = useState(false);
  const [sending, setSending] = useState(false);
  // payment just recorded whose receipt goes out once the page shows it (the PDF includes it)
  const [receiptFor, setReceiptFor] = useState(null);
  const sendReceiptRef = useRef(null);
  useEffect(() => {
    if (!receiptFor || !invoice) return;
    setReceiptFor(null);
    sendReceiptRef.current?.(receiptFor);
  }, [receiptFor, invoice]);

  const load = useCallback(async () => {
    try {
      const data = await financeAPI.invoices.getById(id);
      setInvoice(data.invoice);
      setPayments(data.payments || []);
      setPayTo(data.payTo);
      setError("");
    } catch (e) {
      setError(e.message);
    }
  }, [id]);

  // A different invoice starts from a clean slate
  useEffect(() => {
    setInvoice(null);
    setError("");
    load();
  }, [load]);

  // Company details printed in the invoice header (Settings > Company)
  const [company, setCompany] = useState({});
  useEffect(() => {
    settingsAPI
      .get()
      .then((data) => setCompany(data.company || {}))
      .catch(() => {});
  }, []);

  // Personal clients pay their managing admin (Settings > Payment details); others pay the company
  const payee = invoice?.client?.personal
    ? { ...payTo, payeeName: payTo?.bankAccountName || payTo?.name }
    : { ...company, payeeName: company.name || company.legalName };

  // UPI deep link for the balance due; any UPI app opens it with the amount filled in
  const upiLink =
    invoice && payee.upiId && invoice.status !== "cancelled" && invoice.balance > 0
      ? "upi://pay?" +
        [
          ["pa", payee.upiId],
          ["pn", payee.payeeName],
          ["am", Number(invoice.balance).toFixed(2)],
          ["cu", "INR"],
          ["tn", `Invoice ${invoice.number}`],
        ]
          .filter(([, v]) => v)
          // Keep "@" literal: some UPI apps don't decode %40 in the payee address
          .map(([k, v]) => `${k}=${encodeURIComponent(v).replace(/%40/g, "@")}`)
          .join("&")
      : "";
  const [qr, setQr] = useState({ link: "", url: "" });
  useEffect(() => {
    if (!upiLink) return;
    let live = true;
    QRCode.toDataURL(upiLink, { margin: 1, width: 240 })
      .then((url) => live && setQr({ link: upiLink, url }))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [upiLink]);
  const qrUrl = qr.link === upiLink ? qr.url : "";

  const copyPayLink = () =>
    navigator.clipboard
      .writeText(upiLink)
      .then(() => notify("UPI payment link copied", "success"))
      .catch(() => notify("Could not copy the link", "error"));

  const openPay = () => {
    setPay({
      amount: invoice.balance,
      method: "upi",
      reference: "",
      paidAt: toInputDate(),
      note: "",
      // company clients get it by default; a personal client's admin opts in each time
      sendReceipt: Boolean(waNumber(invoice.client?.phone)) && !invoice.client?.personal,
    });
    setPayError("");
    setPayOpen(true);
  };

  // "Pay" from the Clients/Invoices tables lands here with ?pay=1
  const [params, setParams] = useSearchParams();
  useEffect(() => {
    if (!invoice || params.get("pay") !== "1") return;
    setParams({}, { replace: true });
    if (!["cancelled", "paid"].includes(invoice.status) && invoice.balance > 0) openPay();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [invoice]);

  const submitPayment = async (e) => {
    e.preventDefault();
    setSaving(true);
    setPayError("");
    try {
      const { sendReceipt, ...body } = pay;
      const result = await financeAPI.invoices.addPayment(id, {
        ...body,
        paidAt: dateToApi(body.paidAt),
      });
      setPayOpen(false);
      notify("Payment recorded", "success");
      await load();
      if (sendReceipt && result.payment?._id) setReceiptFor(result.payment._id);
    } catch (err) {
      setPayError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const setStatus = async (status) => {
    try {
      await financeAPI.invoices.update(id, { status });
      await load();
    } catch (e) {
      notify(e.message, "error");
    }
  };

  const stopRepeat = async () => {
    const ok = await confirm({
      title: "Stop repeat billing",
      message: `No more invoices will be made after ${invoice.number} for its monthly / yearly services.`,
      confirmLabel: "Stop",
    });
    if (!ok) return;
    try {
      await financeAPI.invoices.stopRepeat(id);
      notify("Repeat billing stopped", "success");
      await load();
    } catch (e) {
      notify(e.message, "error");
    }
  };

  const cancelInvoice = async () => {
    const ok = await confirm({
      title: "Cancel invoice",
      message: `Cancel ${invoice.number}? It will no longer accept payments.`,
      confirmLabel: "Cancel invoice",
    });
    if (ok) setStatus("cancelled");
  };

  const removePayment = async (p) => {
    const ok = await confirm({
      title: "Remove payment",
      message: `Remove payment of ${money(p.amount)}?`,
      confirmLabel: "Remove",
    });
    if (!ok) return;
    try {
      await financeAPI.payments.delete(p._id);
      notify("Payment removed", "success");
      await load();
    } catch (e) {
      notify(e.message, "error");
    }
  };

  // A failed first load replaces the page; a failed refresh only shows a banner (below)
  if (!invoice) return error ? <Alert severity="error">{error}</Alert> : <LoadingState text="Loading invoice..." />;

  const c = invoice.client || {};

  // Browsers use the page title as the saved PDF's file name
  const printInvoice = () => {
    const prev = document.title;
    document.title = `${c.company || c.name || invoice.number} - ${fmtDate(invoice.issueDate)}`.replace(
      /[\\/:*?"<>|]/g,
      "-",
    );
    window.addEventListener("afterprint", () => (document.title = prev), {
      once: true,
    });
    window.print();
  };

  // Ledger: the invoice is a debit, each payment a credit (oldest first)
  let running = 0;
  const ledgerRows = [
    {
      date: invoice.issueDate,
      label: `Invoice ${invoice.number} raised`,
      debit: invoice.total,
      credit: 0,
    },
    ...[...payments]
      .sort((a, b) => new Date(a.paidAt) - new Date(b.paidAt))
      .map((p) => ({
        date: p.paidAt,
        label: `Payment received (${methodLabel(p.method)}${p.reference ? `, ${p.reference}` : ""})`,
        debit: 0,
        credit: p.amount,
      })),
  ].map((row) => {
    running = Math.round((running + row.debit - row.credit) * 100) / 100;
    return { ...row, balance: running };
  });
  const canPay = !["cancelled", "paid"].includes(invoice.status) && invoice.balance > 0;

  const showPayment = Boolean(payee.bankAccountNumber || payee.upiId);
  // Company stamp, pressed loosely near the bottom of every invoice (personal clients too).
  // It floats over the page instead of taking a row, so it never adds height or a page.
  // Tilt and position vary a little per invoice, like a real stamp, but come from the
  // invoice number so the same invoice always looks (and prints) the same.
  // FNV-1a hash of the number, then mixed per value so neighbouring invoices differ
  const seed = [...(invoice?.number || "")].reduce(
    (h, ch) => Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0,
    2166136261,
  );
  const pick = (min, max, salt) => {
    let x = Math.imul(seed ^ Math.imul(salt + 1, 0x9e3779b1), 0x85ebca6b) >>> 0;
    x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35) >>> 0;
    return min + (((x ^ (x >>> 16)) >>> 0) / 4294967296) * (max - min);
  };
  const stampTilt = pick(-16, 10, 0);
  const stampRight = pick(24, 38, 3); // % from the right edge: between the details and the QR
  const stampLift = pick(0, 22, 6); // px above the closing row's last line
  const stamp = (
    <Box
      component="img"
      src={companyStamp}
      alt={`${company.name || "BuzingBee"} company stamp`}
      sx={{
        position: "absolute",
        right: `${stampRight}%`,
        bottom: stampLift,
        width: 112,
        height: 112,
        transform: `rotate(${stampTilt}deg)`,
        pointerEvents: "none",
        // let the paper (and any text under it) show through, like ink
        mixBlendMode: "multiply",
        opacity: 0.92,
        "@media print": {
          width: 100,
          height: 100,
          printColorAdjust: "exact",
          WebkitPrintColorAdjust: "exact",
        },
      }}
    />
  );
  const editable = !["cancelled", "paid"].includes(invoice.status);
  const overdue = canPay && new Date(invoice.dueDate) < new Date(new Date().toDateString());
  // monthly / yearly line items get a Billing column on the printed invoice
  const repeats = invoice.items.some((it) => isRepeat(it.billing));
  const clientName = c.billingName || c.company || c.name || "Client";
  const phone = waNumber(c.phone);
  // Payment reminder the admin sends from their own WhatsApp
  const reminder = [
    `Hi ${c.name || clientName},`,
    `This is a reminder for invoice ${invoice.number} from ${company.name || "BuzingBee"}.`,
    `Amount due: ${money(invoice.balance)}${canPay ? `, due on ${fmtDate(invoice.dueDate)}` : ""}.`,
    payee.upiId ? `Pay by UPI to ${payee.upiId}.` : "",
    "Thank you!",
  ]
    .filter(Boolean)
    .join("\n");
  // Draws the printable invoice to an A4 PDF (more pages when it is taller than one)
  const makePdf = async () => {
    const [{ default: html2canvas }, { jsPDF }, logo] = await Promise.all([
      import("html2canvas-pro"),
      import("jspdf"),
      settingsAPI.getLogoBlob().catch(() => null),
    ]);
    // the logo's R2 address can't be drawn into a canvas; a local copy can
    const logoUrl = logo && URL.createObjectURL(logo);
    flushSync(() => setCapturing(true)); // the sheet must be in the page before it is drawn
    try {
      const canvas = await html2canvas(sheetRef.current, {
        scale: 2,
        useCORS: true,
        backgroundColor: "#ffffff",
        onclone: (doc) => {
          if (logoUrl) doc.querySelectorAll('img[alt="Company logo"]').forEach((img) => (img.src = logoUrl));
        },
      });
      const pdf = new jsPDF({ unit: "mm", format: "a4" });
      const width = 210;
      const height = (canvas.height * width) / canvas.width;
      const image = canvas.toDataURL("image/jpeg", 0.9);
      for (let top = 0; top < height - 1; top += 297) {
        if (top) pdf.addPage();
        pdf.addImage(image, "JPEG", 0, -top, width, height);
      }
      return pdf.output("blob");
    } finally {
      setCapturing(false);
      if (logoUrl) URL.revokeObjectURL(logoUrl);
    }
  };
  const sendInvoice = async () => {
    const yes = await confirm({
      title: "Send invoice on WhatsApp?",
      message: `${invoice.number} goes to ${c.name || clientName} on +91 ••••••${phone.slice(-4)} as a PDF.`,
      confirmLabel: "Send",
    });
    if (!yes) return;
    setSending(true);
    try {
      const pdf = await makePdf();
      const result = await financeAPI.invoices.sendWhatsApp(id, pdf, `invoice_${invoice.number}.pdf`);
      notify(result.message || "Invoice sent on WhatsApp", "success");
    } catch (e) {
      notify(e.message, "error");
    } finally {
      setSending(false);
    }
  };
  // Receipt for a payment just recorded: the invoice PDF (now showing it) on WhatsApp
  sendReceiptRef.current = async (paymentId) => {
    setSending(true);
    try {
      const pdf = await makePdf();
      const result = await financeAPI.invoices.sendWhatsApp(id, pdf, `invoice_${invoice.number}.pdf`, paymentId);
      notify(result.message || "Receipt sent on WhatsApp", "success");
    } catch (e) {
      notify(`Receipt not sent: ${e.message}`, "error");
    } finally {
      setSending(false);
    }
  };
  const sendWhatsApp = () =>
    window.open(`https://wa.me/91${phone}?text=${encodeURIComponent(reminder)}`, "_blank", "noopener");
  const closeMore = () => setMoreAnchor(null);
  const more = (fn) => () => {
    closeMore();
    fn();
  };

  return (
    <Box>
      <Box className="no-print">
        {/* Header: number, status, client, and the actions */}
        <Stack
          direction={{ xs: "column", md: "row" }}
          spacing={2}
          sx={{
            mb: 2.5,
            justifyContent: "space-between",
            alignItems: { md: "center" },
          }}
        >
          <Stack direction="row" spacing={1.5} sx={{ alignItems: "center", minWidth: 0 }}>
            <IconButton aria-label="Back to invoices" onClick={() => navigate("/dashboard/finance/invoices")}>
              <ArrowLeft size={20} />
            </IconButton>
            <Box sx={{ minWidth: 0 }}>
              <Stack direction="row" spacing={1.25} sx={{ alignItems: "center" }}>
                <Typography variant="h4" component="h1" sx={{ fontSize: { xs: 22, md: 28 } }}>
                  {invoice.number}
                </Typography>
                <StatusBadge status={overdue ? "overdue" : invoice.status} />
              </Stack>
              <Typography color="text.secondary" noWrap sx={{ fontSize: 14 }}>
                {clientName} · Issued {fmtDate(invoice.issueDate)}
              </Typography>
            </Box>
          </Stack>
          <Stack direction="row" spacing={1} sx={{ flexWrap: "wrap", rowGap: 1, alignItems: "center" }}>
            {editable && (
              <Button
                variant="outlined"
                startIcon={<Pencil />}
                onClick={() => navigate(`/dashboard/finance/invoices/${id}/edit`)}
              >
                Edit
              </Button>
            )}
            <Button variant="outlined" startIcon={<Printer />} onClick={printInvoice}>
              Invoice PDF
            </Button>
            {phone && invoice.status !== "cancelled" && (
              <Button
                variant="outlined"
                color="success"
                startIcon={<MessageCircle />}
                onClick={sendInvoice}
                disabled={sending}
              >
                {sending ? "Sending..." : "Send invoice"}
              </Button>
            )}
            {canPay && (
              <Button variant="contained" startIcon={<Banknote />} onClick={openPay}>
                Record payment
              </Button>
            )}
            <IconButton aria-label="More actions" onClick={(e) => setMoreAnchor(e.currentTarget)}>
              <MoreVertical size={20} />
            </IconButton>
            <Menu
              anchorEl={moreAnchor}
              open={Boolean(moreAnchor)}
              onClose={closeMore}
              anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
              transformOrigin={{ vertical: "top", horizontal: "right" }}
            >
              {invoice.status === "draft" && (
                <MenuItem onClick={more(() => setStatus("sent"))}>
                  <ListItemIcon>
                    <Send size={16} />
                  </ListItemIcon>
                  Mark as sent
                </MenuItem>
              )}
              {upiLink && (
                <MenuItem onClick={more(copyPayLink)}>
                  <ListItemIcon>
                    <Link2 size={16} />
                  </ListItemIcon>
                  Copy UPI pay link
                </MenuItem>
              )}
              <MenuItem
                onClick={more(() =>
                  navigator.clipboard
                    .writeText(reminder)
                    .then(() => notify("Reminder copied", "success"))
                    .catch(() => notify("Could not copy", "error")),
                )}
              >
                <ListItemIcon>
                  <Copy size={16} />
                </ListItemIcon>
                Copy reminder text
              </MenuItem>
              {invoice.status !== "cancelled" && invoice.amountPaid === 0 && (
                <MenuItem onClick={more(cancelInvoice)} sx={{ color: "error.main" }}>
                  <ListItemIcon sx={{ color: "inherit" }}>
                    <Ban size={16} />
                  </ListItemIcon>
                  Cancel invoice
                </MenuItem>
              )}
            </Menu>
          </Stack>
        </Stack>

        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            Couldn't refresh this invoice: {error}
          </Alert>
        )}

        {/* Money at a glance */}
        <Box
          sx={{
            display: "grid",
            gap: 2,
            mb: 2.5,
            gridTemplateColumns: {
              xs: "repeat(2, minmax(0, 1fr))",
              md: "repeat(4, minmax(0, 1fr))",
            },
          }}
        >
          <SummaryCard tone="blue" label="Total" value={money(invoice.total)} icon={<Receipt />} />
          <SummaryCard tone="green" label="Paid" value={money(invoice.amountPaid)} icon={<IndianRupee />} />
          <SummaryCard
            tone={invoice.balance > 0 ? "red" : "green"}
            label="Balance due"
            value={money(invoice.balance)}
            icon={<Wallet />}
          />
          <SummaryCard
            tone={overdue ? "red" : "amber"}
            label={overdue ? "Overdue since" : "Due date"}
            value={fmtDate(invoice.dueDate)}
            icon={<CalendarClock />}
          />
        </Box>

        <Grid container spacing={2.5}>
          {/* Left: what was billed, and the money movements */}
          <Grid size={{ xs: 12, lg: 8 }}>
            <Stack spacing={2.5}>
              <DataTable
                columns={[
                  {
                    key: "description",
                    label: "Service",
                    mobile: "title",
                    value: (it) => it.description,
                  },
                  {
                    key: "billing",
                    label: "Billing",
                    value: (it) => billingText(it),
                  },
                  {
                    key: "nextBillAt",
                    label: "Next invoice",
                    value: (it) => (it.nextBillAt ? new Date(it.nextBillAt).getTime() : null),
                    render: (it) => (it.nextBillAt ? fmtDate(it.nextBillAt) : "—"),
                  },
                  {
                    key: "quantity",
                    label: "Qty",
                    align: "right",
                    value: (it) => it.quantity,
                  },
                  {
                    key: "rate",
                    label: "Rate",
                    align: "right",
                    value: (it) => it.rate,
                    render: (it) => money(it.rate),
                  },
                  {
                    key: "amount",
                    label: "Amount",
                    align: "right",
                    value: (it) => it.amount,
                    render: (it) => (
                      <Box component="span" sx={{ fontWeight: 600 }}>
                        {money(it.amount)}
                      </Box>
                    ),
                  },
                ]}
                rows={invoice.items.map((it, i) => ({ ...it, _id: String(i) }))}
                minWidth={760}
                countLabel="services"
                toolbar={
                  <Stack direction="row" spacing={1} sx={{ alignItems: "center", px: 1, flexWrap: "wrap" }} useFlexGap>
                    <Typography sx={{ fontWeight: 600, fontSize: 16 }}>Services</Typography>
                    {invoice.items.some((it) => it.nextBillAt) && invoice.status !== "cancelled" && (
                      <Button size="small" color="error" onClick={stopRepeat} sx={{ ml: "auto" }}>
                        Stop repeat billing
                      </Button>
                    )}
                  </Stack>
                }
                empty={{
                  icon: <Receipt />,
                  title: "No services",
                  text: "This invoice has no line items.",
                }}
              />

              <DataTable
                columns={[
                  {
                    key: "paidAt",
                    label: "Date",
                    mobile: "title",
                    value: (p) => new Date(p.paidAt).getTime(),
                    render: (p) => fmtDate(p.paidAt),
                  },
                  {
                    key: "method",
                    label: "Method",
                    value: (p) => methodLabel(p.method),
                  },
                  {
                    key: "reference",
                    label: "Reference",
                    value: (p) => p.reference || "—",
                  },
                  { key: "note", label: "Note", value: (p) => p.note || "—" },
                  {
                    key: "amount",
                    label: "Amount",
                    align: "right",
                    value: (p) => p.amount,
                    render: (p) => (
                      <Box component="span" sx={{ color: "success.main", fontWeight: 600 }}>
                        {money(p.amount)}
                      </Box>
                    ),
                  },
                ]}
                rows={payments}
                minWidth={560}
                countLabel="payments"
                toolbar={
                  <Stack
                    direction="row"
                    sx={{
                      alignItems: "center",
                      justifyContent: "space-between",
                      px: 1,
                      width: "100%",
                    }}
                  >
                    <Typography sx={{ fontWeight: 600, fontSize: 16 }}>Payment history</Typography>
                    {canPay && (
                      <Button size="small" startIcon={<Banknote />} onClick={openPay}>
                        Record payment
                      </Button>
                    )}
                  </Stack>
                }
                actions={(p) => (
                  <IconButton size="small" color="error" aria-label="Remove payment" onClick={() => removePayment(p)}>
                    <Trash2 size={17} />
                  </IconButton>
                )}
                empty={{
                  icon: <IndianRupee />,
                  title: "No payments yet",
                  text: "Payments you record show here.",
                }}
              />

              <DataTable
                columns={[
                  {
                    key: "date",
                    label: "Date",
                    mobile: "title",
                    value: (r) => new Date(r.date).getTime(),
                    render: (r) => fmtDate(r.date),
                  },
                  { key: "label", label: "Particulars", value: (r) => r.label },
                  {
                    key: "debit",
                    label: "Debit",
                    align: "right",
                    value: (r) => r.debit,
                    render: (r) => (r.debit ? money(r.debit) : "—"),
                  },
                  {
                    key: "credit",
                    label: "Credit",
                    align: "right",
                    value: (r) => r.credit,
                    render: (r) =>
                      r.credit ? (
                        <Box component="span" sx={{ color: "success.main", fontWeight: 600 }}>
                          {money(r.credit)}
                        </Box>
                      ) : (
                        "—"
                      ),
                  },
                  {
                    key: "balance",
                    label: "Balance",
                    align: "right",
                    value: (r) => r.balance,
                    render: (r) => <b>{money(r.balance)}</b>,
                  },
                ]}
                rows={ledgerRows.map((r, i) => ({ ...r, _id: String(i) }))}
                minWidth={600}
                countLabel="entries"
                toolbar={<Typography sx={{ fontWeight: 600, fontSize: 16, px: 1 }}>Invoice ledger</Typography>}
              />
            </Stack>
          </Grid>

          {/* Right: who, when, and how to get paid */}
          <Grid size={{ xs: 12, lg: 4 }}>
            <Stack spacing={2.5}>
              <Section
                title="Client"
                action={
                  c._id && (
                    <Button size="small" onClick={() => navigate(`/dashboard/finance/clients/${c._id}`)}>
                      View
                    </Button>
                  )
                }
              >
                <Typography sx={{ fontWeight: 600 }}>{clientName}</Typography>
                {(c.billingName || c.company) && c.name && (
                  <Typography variant="body2" color="text.secondary">
                    Attn: {c.name}
                  </Typography>
                )}
                <Divider sx={{ my: 1.25 }} />
                {c.phone && <InfoRow label="Phone">{c.phone}</InfoRow>}
                {c.email && <InfoRow label="Email">{c.email}</InfoRow>}
                {(c.city || c.state) && (
                  <InfoRow label="Location">{[c.city, c.state].filter(Boolean).join(", ")}</InfoRow>
                )}
                {c.gstin && <InfoRow label="GSTIN">{c.gstin}</InfoRow>}
              </Section>

              <Section title="Amount">
                <InfoRow label="Subtotal">{money(invoice.subtotal)}</InfoRow>
                {invoice.discount > 0 && <InfoRow label="Discount">− {money(invoice.discount)}</InfoRow>}
                {invoice.taxRate > 0 && (
                  <InfoRow label={`Tax (${invoice.taxRate}%)`}>{money(invoice.taxAmount)}</InfoRow>
                )}
                <Divider sx={{ my: 0.75 }} />
                <InfoRow label="Total">
                  <b>{money(invoice.total)}</b>
                </InfoRow>
                <InfoRow label="Paid">
                  <Box component="span" sx={{ color: "success.main" }}>
                    {money(invoice.amountPaid)}
                  </Box>
                </InfoRow>
                <InfoRow label="Balance due">
                  <Box
                    component="span"
                    sx={{
                      color: invoice.balance > 0 ? "error.main" : "success.main",
                      fontWeight: 700,
                    }}
                  >
                    {money(invoice.balance)}
                  </Box>
                </InfoRow>
              </Section>

              <Section title="Details">
                <InfoRow label="Issued">{fmtDate(invoice.issueDate)}</InfoRow>
                <InfoRow label="Due">{fmtDate(invoice.dueDate)}</InfoRow>
                {invoice.remindersSent > 0 && (
                  <InfoRow label="Auto reminders">
                    {invoice.remindersSent} of 3 · last {fmtDate(invoice.lastReminderAt)}
                  </InfoRow>
                )}
                {invoice.billedBy?.username && <InfoRow label="Billed by">{invoice.billedBy.username}</InfoRow>}
                {payee.upiId && <InfoRow label="UPI ID">{payee.upiId}</InfoRow>}
                {(invoice.notes || invoice.terms) && <Divider sx={{ my: 1 }} />}
                {invoice.notes && (
                  <Typography variant="body2" sx={{ whiteSpace: "pre-line", mb: 0.75 }}>
                    {invoice.notes}
                  </Typography>
                )}
                {invoice.terms && (
                  <Typography variant="body2" color="text.secondary" sx={{ whiteSpace: "pre-line" }}>
                    {invoice.terms}
                  </Typography>
                )}
              </Section>

              {canPay && (
                <Section title="Payment reminder">
                  <Typography
                    variant="body2"
                    color="text.secondary"
                    sx={{
                      whiteSpace: "pre-line",
                      bgcolor: "action.hover",
                      p: 1.5,
                      borderRadius: 1.5,
                      mb: 1.5,
                    }}
                  >
                    {reminder}
                  </Typography>
                  {phone ? (
                    <Button
                      fullWidth
                      variant="contained"
                      color="success"
                      startIcon={<MessageCircle />}
                      onClick={sendWhatsApp}
                    >
                      Open in my WhatsApp
                    </Button>
                  ) : (
                    <Typography variant="body2" color="text.secondary">
                      Add a mobile number to this client to send it on WhatsApp.
                    </Typography>
                  )}
                </Section>
              )}
            </Stack>
          </Grid>
        </Grid>
      </Box>

      {/* The printable invoice (logo, stamp, QR): only for "Invoice PDF", never on screen */}
      <Box
        sx={
          capturing
            ? { position: "fixed", left: -10000, top: 0, width: 794 }
            : { display: "none", "@media print": { display: "block" } }
        }
      >
        <Paper
          ref={sheetRef}
          sx={{
            position: "relative",
            p: { xs: 2.5, sm: 5 },
            // on paper: tighter table rows so payment details and the stamp stay on page one
            "@media print": {
              border: 0,
              p: 0,
              "& .MuiTableCell-root": { py: 0.75 },
            },
          }}
        >
          <Stack direction={{ xs: "column", sm: "row" }} spacing={2} sx={{ justifyContent: "space-between", mb: 4 }}>
            <Box>
              <Box sx={{ mb: 1.5 }}>
                <BrandMark size={56} />
              </Box>
              {company.legalName && (
                <Typography variant="body2" color="text.secondary">
                  {company.legalName}
                </Typography>
              )}
              {company.email && (
                <Typography variant="body2" color="text.secondary">
                  {company.email}
                </Typography>
              )}
              {(company.address || company.city) && (
                <Typography variant="body2" color="text.secondary">
                  {[company.address, company.city, [company.state, company.postalCode].filter(Boolean).join(" ")]
                    .filter(Boolean)
                    .join(", ")}
                </Typography>
              )}
              {company.phone && (
                <Typography variant="body2" color="text.secondary">
                  {company.phone}
                </Typography>
              )}
              {(company.gstin || company.pan) && (
                <Typography variant="body2" color="text.secondary">
                  {[company.gstin && `GSTIN: ${company.gstin}`, company.pan && `PAN: ${company.pan}`]
                    .filter(Boolean)
                    .join(" · ")}
                </Typography>
              )}
            </Box>
            <Box sx={{ textAlign: { sm: "right" }, flexShrink: 0 }}>
              <Typography
                component="h2"
                sx={{
                  fontSize: { xs: 28, sm: 36 },
                  fontWeight: 800,
                  letterSpacing: "0.08em",
                  lineHeight: 1.1,
                }}
              >
                INVOICE
              </Typography>
              <Typography sx={{ fontWeight: 600, fontSize: 18, mt: 0.5, mb: 1.5 }}># {invoice.number}</Typography>
              <Typography>
                <b>Issued:</b> {fmtDate(invoice.issueDate)}
              </Typography>
              <Typography>
                <b>Due:</b> {fmtDate(invoice.dueDate)}
              </Typography>
            </Box>
          </Stack>

          <Box sx={{ mb: 3 }}>
            <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
              BILL TO
            </Typography>
            {/* billing name (or company) is the party billed; the contact goes under it */}
            <Typography sx={{ fontWeight: 600 }}>{c.billingName || c.company || c.name}</Typography>
            {(c.billingName || c.company) && <Typography>Attn: {c.name}</Typography>}
            {c.address && <Typography>{c.address}</Typography>}
            {(c.city || c.state || c.pincode) && (
              <Typography>
                {[c.city, [c.state, c.pincode].filter(Boolean).join(" ")].filter(Boolean).join(", ")}
              </Typography>
            )}
            {c.email && <Typography>{c.email}</Typography>}
            {(c.gstin || c.pan) && (
              <Typography>
                {[c.gstin && `GSTIN: ${c.gstin}`, c.pan && `PAN: ${c.pan}`].filter(Boolean).join(" · ")}
              </Typography>
            )}
          </Box>

          <TableContainer>
            <Table size="small" sx={stackOnPhone}>
              <TableHead>
                <TableRow>
                  <TableCell>Description</TableCell>
                  {repeats && <TableCell>Billing</TableCell>}
                  <TableCell align="right">Qty</TableCell>
                  <TableCell align="right">Rate</TableCell>
                  <TableCell align="right">Amount</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {invoice.items.map((it, i) => (
                  <TableRow key={i}>
                    <TableCell data-primary>{it.description}</TableCell>
                    {repeats && (
                      <TableCell data-label="Billing" sx={{ whiteSpace: "nowrap" }}>
                        {isRepeat(it.billing) ? `${billingText(it)} ${periodWord(it.billing, it.periods)}` : "One-time"}
                      </TableCell>
                    )}
                    <TableCell data-label="Qty" align="right">
                      {it.quantity}
                    </TableCell>
                    <TableCell data-label="Rate" align="right">
                      {money(it.rate)}
                    </TableCell>
                    <TableCell data-label="Amount" align="right">
                      {money(it.amount)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>

          <Stack spacing={1} sx={{ ml: "auto", mt: 3, width: { xs: "100%", sm: 300 } }}>
            <SumRow label="Subtotal" value={money(invoice.subtotal)} />
            {invoice.discount > 0 && <SumRow label="Discount" value={`− ${money(invoice.discount)}`} />}
            {invoice.taxRate > 0 && <SumRow label={`Tax (${invoice.taxRate}%)`} value={money(invoice.taxAmount)} />}
            <Divider />
            <SumRow strong label="Total" value={money(invoice.total)} />
            <SumRow label="Paid" value={money(invoice.amountPaid)} color="success.main" />
            <Divider />
            <SumRow strong label="Balance due" value={money(invoice.balance)} />
            {canPay && (
              <Typography variant="body2" color="text.secondary" sx={{ textAlign: "right" }}>
                Next due date: <b>{fmtDate(invoice.dueDate)}</b>
              </Typography>
            )}
          </Stack>

          {/* Partly paid: the invoice lists what has been received so far */}
          {canPay && payments.length > 0 && (
            <Box sx={{ mt: 4, breakInside: "avoid" }}>
              <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
                PAYMENT HISTORY
              </Typography>
              <Table size="small" sx={stackOnPhone}>
                <TableHead>
                  <TableRow>
                    <TableCell>Date</TableCell>
                    <TableCell>Method</TableCell>
                    <TableCell>Reference</TableCell>
                    <TableCell align="right">Amount</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {payments.map((p) => (
                    <TableRow key={p._id}>
                      <TableCell data-primary>{fmtDate(p.paidAt)}</TableCell>
                      <TableCell data-label="Method">{methodLabel(p.method)}</TableCell>
                      <TableCell data-label="Reference">{p.reference || "—"}</TableCell>
                      <TableCell data-label="Amount" align="right">
                        {money(p.amount)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Box>
          )}

          {showPayment && (
            <Stack
              direction={{ xs: "column", sm: "row" }}
              spacing={3}
              sx={{
                mt: 4,
                pt: 3,
                borderTop: 1,
                borderColor: "divider",
                justifyContent: "space-between",
                alignItems: { sm: "center" },
                breakInside: "avoid",
                "@media print": {
                  mt: 2.5,
                  pt: 2,
                  flexDirection: "row",
                  alignItems: "center",
                },
              }}
            >
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
                  PAYMENT INFORMATION
                </Typography>
                {[
                  ["Account name", payee.bankAccountName],
                  ["Bank", payee.bankName],
                  ["Account no.", payee.bankAccountNumber],
                  ["IFSC", payee.bankIfsc],
                  ["UPI ID", payee.upiId],
                ]
                  .filter(([, v]) => v)
                  .map(([label, v]) => (
                    <Typography key={label} variant="body2">
                      <b>{label}:</b> {v}
                    </Typography>
                  ))}
                {upiLink && (
                  <Typography variant="body2" sx={{ mt: 1 }}>
                    <b>Amount due:</b> {money(invoice.balance)} ·{" "}
                    <Box component="a" href={upiLink} sx={{ color: "primary.dark", fontWeight: 600 }}>
                      Pay via UPI
                    </Box>
                  </Typography>
                )}
              </Box>
              {qrUrl && (
                <Box sx={{ textAlign: "center", flexShrink: 0 }}>
                  <Box
                    component="img"
                    src={qrUrl}
                    alt="UPI payment QR code"
                    sx={{
                      width: 120,
                      height: 120,
                      display: "block",
                      mx: "auto",
                      "@media print": { width: 100, height: 100 },
                    }}
                  />
                  <Typography variant="caption" color="text.secondary">
                    Scan to pay {money(invoice.balance)}
                  </Typography>
                </Box>
              )}
            </Stack>
          )}

          {/* The stamp is placed against this box, so the legal note below stays clear of it */}
          <Box sx={{ position: "relative" }}>
            {/* Closing row: footer note and terms on the left, the company stamp on the right,
              so the stamp shares the last lines of the page instead of starting a new one */}
            <Stack
              direction={{ xs: "column", sm: "row" }}
              spacing={3}
              sx={{
                mt: 4,
                justifyContent: "space-between",
                alignItems: { sm: "flex-end" },
                breakInside: "avoid",
                "@media print": {
                  mt: 2,
                  flexDirection: "row",
                  alignItems: "flex-end",
                },
              }}
            >
              <Box sx={{ minWidth: 0, flex: 1 }}>
                {(invoice.notes || invoice.terms) && (
                  <Box>
                    {invoice.notes && <Typography sx={{ mb: 1 }}>{invoice.notes}</Typography>}
                    {invoice.terms && (
                      <Typography variant="body2" color="text.secondary">
                        {invoice.terms}
                      </Typography>
                    )}
                  </Box>
                )}
                {company.invoiceFooter && (
                  <Typography variant="body2" color="text.secondary" sx={{ mt: 2, whiteSpace: "pre-line" }}>
                    {company.invoiceFooter}
                  </Typography>
                )}
              </Box>
            </Stack>
            {stamp}
          </Box>
          {/* Payment-gateway (PhonePe) disclosure; personal clients pay their admin, not BuzingBee.
            Below the stamp's row so the stamp never covers it */}
          {!invoice.client?.personal && (
            <Typography
              variant="caption"
              color="text.secondary"
              component="p"
              sx={{
                display: "block",
                mt: 3,
                "& a": { color: "inherit" },
                "@media print": { mt: 2 },
              }}
            >
              Payment is collected by BuzingBee for its own digital services and may be processed through PhonePe or
              other authorised payment gateways. By paying, you agree to our{" "}
              <a href={`${SITE_URL}/terms-and-conditions`}>Terms &amp; Conditions</a> and{" "}
              <a href={`${SITE_URL}/privacy-policy`}>Privacy Policy</a>. Refunds follow our Refund &amp; Cancellation
              Policy: <a href={`${SITE_URL}/refund-policy`}>buzingbee.com/refund-policy</a>.
            </Typography>
          )}
        </Paper>
      </Box>

      {payOpen && (
        <Modal title="Record payment" onClose={() => setPayOpen(false)}>
          <Box component="form" onSubmit={submitPayment}>
            <Grid container spacing={2} sx={{ pt: 1 }}>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  type="number"
                  label="Amount (₹)"
                  required
                  value={pay.amount}
                  onChange={(e) => setPay({ ...pay, amount: e.target.value })}
                  helperText={`Balance due ${money(invoice.balance)}`}
                  slotProps={{
                    htmlInput: { step: "any", min: 0.01, max: invoice.balance },
                  }}
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <DateField
                  label="Date"
                  value={pay.paidAt}
                  onChange={(e) => setPay({ ...pay, paidAt: e.target.value })}
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  select
                  label="Method"
                  value={pay.method}
                  onChange={(e) => setPay({ ...pay, method: e.target.value })}
                >
                  {PAYMENT_METHODS.map(([v, l]) => (
                    <MenuItem key={v} value={v}>
                      {l}
                    </MenuItem>
                  ))}
                </TextField>
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  label="Reference / UTR"
                  value={pay.reference}
                  onChange={(e) => setPay({ ...pay, reference: e.target.value })}
                />
              </Grid>
              <Grid size={12}>
                <TextField label="Note" value={pay.note} onChange={(e) => setPay({ ...pay, note: e.target.value })} />
              </Grid>
              {phone && (
                <Grid size={12}>
                  <FormControlLabel
                    control={
                      <Checkbox
                        checked={pay.sendReceipt}
                        onChange={(e) => setPay({ ...pay, sendReceipt: e.target.checked })}
                      />
                    }
                    label={`Send receipt on WhatsApp to +91 ••••••${phone.slice(-4)}`}
                  />
                </Grid>
              )}
              {payError && (
                <Grid size={12}>
                  <Alert severity="error">{payError}</Alert>
                </Grid>
              )}
            </Grid>
            <DialogActions sx={{ px: 0, pt: 3, pb: 0 }}>
              <Button color="inherit" onClick={() => setPayOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="contained" disabled={saving}>
                {saving ? "Saving..." : "Save payment"}
              </Button>
            </DialogActions>
          </Box>
        </Modal>
      )}
    </Box>
  );
}
