import { useEffect, useRef, useState } from "react";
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
import { BUZINGBEE, gstRate, PAID_BY, payDetails, waLink } from "../utils/plan";
import stamp from "../assets/stamp.png";

// Printed colours: fixed, so the PDF looks the same whatever the app around it wears
const INK = "#1f2937";
const MUTED = "#6b7280";
const LINE = "#e5e7eb";
const HONEY = "#f5a623";
const num = { textAlign: "right", fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" };

const Party = ({ label, name, lines, right }) => (
  <Box sx={{ flex: 1, minWidth: 0, textAlign: { sm: right ? "right" : "left" } }}>
    <Typography sx={{ fontSize: 12, color: MUTED, mb: 0.5 }}>{label}</Typography>
    <Typography sx={{ fontSize: 15, fontWeight: 700, mb: 0.25 }}>{name}</Typography>
    {lines.filter(Boolean).map((l) => (
      <Typography key={l} sx={{ fontSize: 12.5, lineHeight: 1.6, color: MUTED, whiteSpace: "pre-line", overflowWrap: "anywhere" }}>
        {l}
      </Typography>
    ))}
  </Box>
);

const Sum = ({ label, value, strong }) => (
  <Stack direction="row" sx={{ justifyContent: "space-between", gap: 3, py: 0.6, fontSize: strong ? 17 : 13.5, fontWeight: strong ? 700 : 400, ...(strong && { mt: 0.75, pt: 1.25, borderTop: `1px solid ${LINE}` }) }}>
    <span>{label}</span>
    <Box component="span" sx={num}>
      {value}
    </Box>
  </Stack>
);

// GST as the law splits it: half to the centre and half to the state inside one state, IGST between
// two. Only once BuzingBee's own GSTIN is on the invoice; plain "GST" until then
const taxLines = (b, seller, buyer) => {
  const rate = gstRate(b);
  if (!seller.gstin) return [[`GST ${rate}%`, b.gst]];
  if (buyer.state && buyer.state !== seller.state) return [[`IGST ${rate}%`, b.gst]];
  return [[`CGST ${rate / 2}%`, b.gst / 2], [`SGST ${rate / 2}%`, b.gst / 2]];
};

// One invoice as it is printed, and the PDF made from it
export default function PlanInvoice({ invoice: b, seller, buyer, onClose }) {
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

  const download = async () => {
    setBusy(true);
    try {
      const [{ default: html2canvas }, { jsPDF }] = await Promise.all([import("html2canvas-pro"), import("jspdf")]);
      // drawn as wide as on a computer, also when it is made on a phone
      const canvas = await html2canvas(sheet.current, {
        scale: 2,
        backgroundColor: "#ffffff",
        windowWidth: 1200,
        onclone: (_, el) => {
          el.style.width = "760px";
          el.style.padding = "40px";
        },
      });
      const pdf = new jsPDF({ unit: "mm", format: "a4" });
      pdf.addImage(canvas.toDataURL("image/jpeg", 0.92), "JPEG", 5, 5, 200, (canvas.height * 200) / canvas.width);
      pdf.save(`Invoice_${b.number}.pdf`);
    } catch {
      notify("Could not make the PDF. Please try again.", "error");
    } finally {
      setBusy(false);
    }
  };

  const payTo = payDetails(seller).map(([label, value]) => `${label}: ${value}`);
  const cell = { py: 1.25, px: 1.5, fontSize: 13.5 };

  return (
    <Modal wide title={`Invoice ${b.number}`} onClose={onClose} busy={busy}>
      <Box ref={sheet} sx={{ bgcolor: "#fff", color: INK, width: "100%", maxWidth: 760, mx: "auto", p: { xs: 0, sm: 3 } }}>
        <Stack direction="row" sx={{ justifyContent: "space-between", alignItems: "flex-start", gap: 2, pb: 2.5, borderBottom: `3px solid ${HONEY}` }}>
          {logo ? <Box component="img" src={logo} alt="BuzingBee" sx={{ height: { xs: 36, sm: 48 }, maxWidth: "55%", objectFit: "contain", objectPosition: "left", mixBlendMode: "multiply" }} /> : <Typography sx={{ fontSize: 20, fontWeight: 700 }}>{seller.name}</Typography>}
          <Box sx={{ textAlign: "right" }}>
            <Typography sx={{ fontSize: { xs: 18, sm: 22 }, fontWeight: 700, lineHeight: 1.2 }}>{seller.gstin ? "Tax invoice" : "Invoice"}</Typography>
            <Typography sx={{ fontSize: 13, fontWeight: 600, whiteSpace: "nowrap" }}>{b.number}</Typography>
            <Typography sx={{ fontSize: 12.5, color: MUTED, whiteSpace: "nowrap" }}>{fmtDate(b.date)}</Typography>
          </Box>
        </Stack>

        <Stack direction={{ xs: "column", sm: "row" }} sx={{ gap: 3, py: 3 }}>
          <Party
            label="From"
            name={seller.legalName || seller.name}
            lines={[
              [seller.address, seller.city, seller.state, seller.postalCode].filter(Boolean).join(", "),
              seller.gstin && `GSTIN ${seller.gstin}`,
              seller.email,
            ]}
          />
          <Party
            right
            label="Billed to"
            name={buyer.name}
            lines={[buyer.address, buyer.state, buyer.gstin && `GSTIN ${buyer.gstin}`]}
          />
        </Stack>

        <Box sx={{ border: `1px solid ${LINE}`, borderRadius: "8px", overflow: "hidden" }}>
          <Box sx={{ display: "grid", gridTemplateColumns: "1fr auto", "& > :nth-of-type(n + 3)": { borderTop: `1px solid ${LINE}` } }}>
            <Box sx={{ ...cell, fontWeight: 600, bgcolor: "#f8f8f6" }}>Description</Box>
            <Box sx={{ ...cell, ...num, fontWeight: 600, bgcolor: "#f8f8f6" }}>Amount</Box>
            {b.lines.flatMap((l) => [
              <Box key={l.label} sx={cell}>
                CRM: {l.label}
              </Box>,
              <Box key={`${l.label} amount`} sx={{ ...cell, ...num }}>
                {money(l.amount)}
              </Box>,
            ])}
          </Box>
        </Box>

        <Stack direction={{ xs: "column", sm: "row" }} sx={{ justifyContent: "space-between", gap: 3, mt: 2.5 }}>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography component="div" sx={{ display: "inline-block", px: 1.25, py: 0.5, borderRadius: "6px", fontSize: 13, fontWeight: 600, ...(b.paidOn ? { color: "#047857", bgcolor: "#ecfdf5" } : { color: "#b45309", bgcolor: "#fffbeb" }) }}>
              {b.paidOn ? `Paid on ${fmtDate(b.paidOn)}` : "Not paid yet"}
            </Typography>
            <Typography component="div" sx={{ mt: 1, fontSize: 12.5, lineHeight: 1.7, color: MUTED }}>
              {b.paidOn
                ? [PAID_BY[b.method] && `Paid by: ${PAID_BY[b.method]}`, b.reference && `Reference: ${b.reference}`].filter(Boolean).map((l) => <div key={l}>{l}</div>)
                : payTo.map((l) => <div key={l}>{l}</div>)}
            </Typography>
          </Box>
          <Box sx={{ width: { sm: 290 }, flexShrink: 0 }}>
            <Sum label="Subtotal" value={money(b.subtotal)} />
            {taxLines(b, seller, buyer).map(([label, value]) => (
              <Sum key={label} label={label} value={money(value)} />
            ))}
            <Sum strong label="Total" value={money(b.total)} />
          </Box>
        </Stack>
        <Typography sx={{ mt: 1, textAlign: { sm: "right" }, fontSize: 12.5, color: MUTED }}>{rupeesInWords(b.total)}</Typography>

        <Stack direction="row" sx={{ justifyContent: "space-between", alignItems: "flex-end", gap: 2, mt: 3, pt: 2, borderTop: `1px solid ${LINE}` }}>
          <Typography sx={{ fontSize: 12, color: MUTED, lineHeight: 1.6 }}>
            Made on a computer, so it needs no signature.
            <br />
            {[seller.website.replace(/^https?:\/\/|\/$/g, ""), seller.phone].filter(Boolean).join(", ")}
          </Typography>
          <Box component="img" src={stamp} alt="" sx={{ width: 84, flexShrink: 0, transform: "rotate(-8deg)", mixBlendMode: "multiply", opacity: 0.9 }} />
        </Stack>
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
