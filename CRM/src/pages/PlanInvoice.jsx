import { useEffect, useRef, useState } from "react";
import QRCode from "qrcode";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { Download } from "lucide-react";
import { settingsAPI } from "../services/api";
import { useFeedback } from "../components/Feedback";
import { Modal } from "../components/Modal";
import { WhatsAppIcon } from "../components/common";
import { fmtDate, money, rupeesInWords } from "../utils/format";
import { BUZINGBEE, count, gstRate, PAID_BY, payDetails, STATES_OF_INDIA, waLink } from "../utils/plan";
import { sheetPdf } from "../utils/sheetPdf";
import { prettyPhone } from "./crm/labels";
import stamp from "../assets/stamp.png";

// Printed colours: fixed, so the PDF looks the same whatever the app around it wears
const INK = "#1f2937";
const MUTED = "#5b6472";
const LINE = "#e5e7eb";
const TINT = "#f8f8f6";
const HONEY = "#f5a623";
const num = { textAlign: "right", fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" };

const Label = ({ children }) => <Typography sx={{ fontSize: 11.5, color: MUTED, mb: 0.5 }}>{children}</Typography>;

const Party = ({ label, name, lines }) => (
  <Box sx={{ minWidth: 0 }}>
    <Label>{label}</Label>
    <Typography sx={{ fontSize: 15, fontWeight: 500, mb: 0.25 }}>{name}</Typography>
    {lines.filter(Boolean).map((l) => (
      <Typography key={l} sx={{ fontSize: 12.5, lineHeight: 1.6, color: MUTED, whiteSpace: "pre-line", overflowWrap: "anywhere" }}>
        {l}
      </Typography>
    ))}
  </Box>
);

const Sum = ({ label, value, strong, sx }) => (
  <Stack direction="row" sx={{ justifyContent: "space-between", gap: 3, px: 1.5, py: 0.6, fontSize: strong ? 15.5 : 13, fontWeight: strong ? 500 : 400, ...sx }}>
    <span>{label}</span>
    <Box component="span" sx={num}>
      {value}
    </Box>
  </Stack>
);

// "Jharkhand (20)", as GST asks for it
const stateWithCode = (state) => {
  const code = Object.keys(STATES_OF_INDIA).find((k) => STATES_OF_INDIA[k] === state);
  return code ? `${state} (${code})` : state;
};

// GST as the law splits it: half to the centre and half to the state inside one state, IGST between
// two. Only once BuzingBee's own GSTIN is on the invoice; plain "GST" until then
const taxLines = (b, seller, buyer) => {
  const rate = gstRate(b);
  if (!seller.gstin) return [[`GST ${rate}%`, b.gst]];
  if (buyer.state && buyer.state !== seller.state) return [[`IGST ${rate}%`, b.gst]];
  return [[`CGST ${rate / 2}%`, b.gst / 2], [`SGST ${rate / 2}%`, b.gst / 2]];
};

// Opens any UPI app with the amount filled in. "@" stays as it is: some apps don't read %40
const upiLink = (b, seller) =>
  b.paidOn || !seller.upiId
    ? ""
    : `upi://pay?${[["pa", seller.upiId], ["pn", seller.legalName || seller.name], ["am", b.total.toFixed(2)], ["cu", "INR"], ["tn", `Invoice ${b.number}`]]
        .map(([k, v]) => `${k}=${encodeURIComponent(v).replace(/%40/g, "@")}`)
        .join("&")}`;

// One invoice as it is printed, and the PDF made from it
export default function PlanInvoice({ invoice: b, seller, buyer, contact, onClose }) {
  const { notify } = useFeedback();
  const sheet = useRef(null);
  const [busy, setBusy] = useState(false);
  const [logo, setLogo] = useState("");
  useEffect(() => {
    let url = "";
    let live = true;
    settingsAPI
      .getLogoBlob()
      .then((blob) => {
        if (!live) return;
        url = URL.createObjectURL(blob);
        setLogo(url);
      })
      .catch(() => {}); // the name is there without it
    return () => {
      live = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, []);

  const upi = upiLink(b, seller);
  const [qr, setQr] = useState("");
  useEffect(() => {
    if (upi) QRCode.toDataURL(upi, { margin: 0, width: 300 }).then(setQr, () => {}); // the UPI ID is there without it
  }, [upi]);

  const kind = seller.gstin ? "Tax invoice" : "Invoice";
  const download = async () => {
    setBusy(true);
    try {
      await sheetPdf(sheet.current, { name: `Invoice_${b.number}.pdf`, title: `${kind} ${b.number}` });
    } catch {
      notify("Could not make the PDF. Please try again.", "error");
    } finally {
      setBusy(false);
    }
  };

  const facts = [
    ["Invoice number", b.number],
    ["Invoice date", fmtDate(b.date)],
    b.from && ["Plan period", `${fmtDate(b.from)} to ${fmtDate(b.until)}`],
    buyer.state && ["Place of supply", stateWithCode(buyer.state)],
    seller.gstin && ["Reverse charge", "No"],
  ].filter(Boolean);
  const pay = b.paidOn
    ? [["Paid on", fmtDate(b.paidOn)], ["Paid by", PAID_BY[b.method]], ["Reference", b.reference]].filter(([, v]) => v)
    : payDetails(seller);
  const wide = { display: { xs: "none", sm: "block" } }; // the columns a phone has no room for
  const cell = { py: 1.25, px: 1.5, fontSize: 13 };
  const head = { ...cell, py: 1, fontSize: 12, fontWeight: 500 };
  const site = seller.website.replace(/^https?:\/\/|\/$/g, "");

  return (
    <Modal wide title={`Invoice ${b.number}`} onClose={onClose} busy={busy}>
      <Box ref={sheet} data-mui-color-scheme="light" sx={{ bgcolor: "#fff", color: INK, width: "100%", maxWidth: 794, mx: "auto", p: { xs: 0, sm: 5 }, border: { sm: `1px solid ${LINE}` }, borderRadius: { sm: 1 }, display: "flex", flexDirection: "column" }}>
        <Stack direction="row" sx={{ justifyContent: "space-between", alignItems: "center", gap: 2, pb: 2, borderBottom: `3px solid ${HONEY}` }}>
          {logo ? <Box component="img" src={logo} alt="BuzingBee" sx={{ height: { xs: 36, sm: 50 }, maxWidth: "55%", objectFit: "contain", objectPosition: "left", mixBlendMode: "multiply" }} /> : <Typography sx={{ fontSize: 20, fontWeight: 500 }}>{seller.name}</Typography>}
          <Typography sx={{ fontSize: { xs: 20, sm: 28 }, fontWeight: 500, lineHeight: 1.2, letterSpacing: "-0.01em" }}>{kind}</Typography>
        </Stack>

        <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr 1fr", sm: facts.length > 4 ? "repeat(3, auto)" : `repeat(${facts.length}, auto)` }, justifyContent: { sm: "space-between" }, columnGap: 3, rowGap: 1.5, mt: 2.5, px: 2, py: 1.5, bgcolor: TINT, borderRadius: "8px" }}>
          {facts.map(([label, value]) => (
            <Box key={label}>
              <Label>{label}</Label>
              <Typography sx={{ fontSize: 13, fontWeight: 500 }}>{value}</Typography>
            </Box>
          ))}
        </Box>

        <Box sx={{ display: "grid", gridTemplateColumns: { sm: "1fr 1fr" }, gap: 3, py: 3 }}>
          <Party
            label="From"
            name={seller.legalName || seller.name}
            lines={[
              [seller.address, seller.city, seller.state, seller.postalCode].filter(Boolean).join(", "),
              seller.gstin && `GSTIN: ${seller.gstin}`,
              seller.phone && `Phone: ${prettyPhone(seller.phone)}`,
              seller.email && `Email: ${seller.email}`,
            ]}
          />
          <Party
            label="Billed to"
            name={buyer.name}
            lines={[
              [buyer.address, buyer.state].filter(Boolean).join(", "),
              buyer.gstin && `GSTIN: ${buyer.gstin}`,
              contact.phone && `Phone: ${prettyPhone(contact.phone)}`,
              contact.email && `Email: ${contact.email}`,
            ]}
          />
        </Box>

        <Box sx={{ border: `1px solid ${LINE}`, borderRadius: "8px", overflow: "hidden", display: "grid", gridTemplateColumns: { xs: "1fr auto", sm: "44px 1fr auto auto auto" } }}>
          <Box sx={{ gridColumn: "1 / -1", display: "grid", gridTemplateColumns: "subgrid", color: "#fff", bgcolor: INK }}>
            <Box sx={{ ...head, ...wide }}>No.</Box>
            <Box sx={head}>Description</Box>
            <Box sx={{ ...head, ...num, ...wide }}>Quantity</Box>
            <Box sx={{ ...head, ...num, ...wide, pl: 4 }}>Rate</Box>
            <Box sx={{ ...head, ...num, pl: 4 }}>Amount</Box>
          </Box>
          {b.lines.map((l, i) => {
            const c = { ...cell, ...(i && { borderTop: `1px solid ${LINE}` }) };
            return (
              <Box key={l.label} sx={{ display: "contents" }}>
                <Box sx={{ ...c, ...wide, color: MUTED }}>{i + 1}</Box>
                <Box sx={{ ...c, minWidth: 0 }}>
                  <Box sx={{ fontWeight: 500 }}>{l.label}</Box>
                  {l.plan && <Box sx={{ mt: 0.25, fontSize: 12, color: MUTED }}>CRM subscription</Box>}
                  {l.qty > 1 && <Box sx={{ display: { sm: "none" }, fontSize: 12, color: MUTED }}>{`${l.qty} x ${money(l.rate)}`}</Box>}
                </Box>
                <Box sx={{ ...c, ...num, ...wide }}>{l.plan ? count(l.qty, "month") : l.qty}</Box>
                <Box sx={{ ...c, ...num, ...wide }}>{money(l.rate)}</Box>
                <Box sx={{ ...c, ...num, fontWeight: 500 }}>{money(l.amount)}</Box>
              </Box>
            );
          })}
        </Box>

        <Stack direction={{ xs: "column-reverse", sm: "row" }} sx={{ justifyContent: "space-between", gap: 4, mt: 2.5 }}>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Label>Amount in words</Label>
            <Typography sx={{ fontSize: 13, fontWeight: 500 }}>{rupeesInWords(b.total)}</Typography>
            {pay.length > 0 && (
              <Stack direction="row" sx={{ gap: 2, justifyContent: "space-between", mt: 2.5, p: 2, border: `1px solid ${LINE}`, borderRadius: "8px" }}>
                <Box sx={{ minWidth: 0 }}>
                  <Typography sx={{ fontSize: 13, fontWeight: 500, mb: 0.75, color: b.paidOn ? "#047857" : INK }}>{b.paidOn ? "Payment received" : "How to pay"}</Typography>
                  <Box sx={{ display: "grid", gridTemplateColumns: "auto 1fr", columnGap: 2, rowGap: 0.4, fontSize: 12.5 }}>
                    {pay.flatMap(([label, value]) => [
                      <Box key={label} sx={{ color: MUTED }}>
                        {label}
                      </Box>,
                      <Box key={`${label} is`} sx={{ fontWeight: 500, overflowWrap: "anywhere" }}>
                        {value}
                      </Box>,
                    ])}
                  </Box>
                </Box>
                {qr && (
                  <Box component="a" href={upi} sx={{ flexShrink: 0, textAlign: "center", fontSize: 11, color: MUTED, textDecoration: "none" }}>
                    <Box component="img" src={qr} alt="UPI code to pay this invoice" sx={{ display: "block", width: 88, height: 88, mb: 0.5 }} />
                    Scan to pay
                  </Box>
                )}
              </Stack>
            )}
          </Box>
          <Box sx={{ width: { sm: 300 }, flexShrink: 0 }}>
            <Sum label={seller.gstin ? "Taxable amount" : "Subtotal"} value={money(b.subtotal)} />
            {taxLines(b, seller, buyer).map(([label, value]) => (
              <Sum key={label} label={label} value={money(value)} />
            ))}
            <Sum strong label="Total" value={money(b.total)} sx={{ mt: 0.75, pt: 1.25, borderTop: `1px solid ${LINE}` }} />
            <Sum label="Paid" value={money(b.paidOn ? b.total : 0)} />
            <Sum strong label="Balance due" value={money(b.paidOn ? 0 : b.total)} sx={{ mt: 1, py: 1.1, borderRadius: "8px", ...(b.paidOn ? { color: "#047857", bgcolor: "#ecfdf5" } : { bgcolor: HONEY }) }} />
            <Box sx={{ width: 200, ml: "auto", mt: 3.5, textAlign: "center" }}>
              <Typography sx={{ fontSize: 12.5, fontWeight: 500 }}>For {seller.legalName || seller.name}</Typography>
              <Box component="img" src={stamp} alt="" sx={{ display: "block", width: 84, height: 84, mx: "auto", my: 0.75, transform: "rotate(-8deg)", mixBlendMode: "multiply", opacity: 0.9 }} />
              <Typography sx={{ pt: 0.5, borderTop: `1px solid ${INK}`, fontSize: 12, color: MUTED }}>Authorised signatory</Typography>
            </Box>
          </Box>
        </Stack>

        <Box sx={{ mt: "auto" }}>
          <Stack direction={{ xs: "column", sm: "row" }} sx={{ justifyContent: "space-between", gap: 0.5, mt: 4, pt: 1.5, borderTop: `1px solid ${LINE}`, fontSize: 11.5, color: MUTED, "& a": { color: "inherit" } }}>
            <span>This is a computer-generated invoice.</span>
            {site && (
              <span>
                Terms: <a href={`https://${site}/terms-and-conditions`}>{site}/terms-and-conditions</a>
              </span>
            )}
          </Stack>
        </Box>
      </Box>
      <Stack direction="row" sx={{ justifyContent: "flex-end", flexWrap: "wrap", gap: 1.5, mt: 2.5 }}>
        {!b.paidOn && (
          <Button variant="outlined" startIcon={<WhatsAppIcon />} href={waLink(BUZINGBEE, `Hi BuzingBee, I want to pay invoice ${b.number} of ${money(b.total)} for the CRM of ${buyer.name}.`)} target="_blank" rel="noopener noreferrer">
            Ask how to pay
          </Button>
        )}
        <Button variant="contained" startIcon={<Download size={16} />} onClick={download} disabled={busy}>
          {busy ? "Making the PDF..." : "Download PDF"}
        </Button>
      </Stack>
    </Modal>
  );
}
