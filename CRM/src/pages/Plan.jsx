import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import ButtonBase from "@mui/material/ButtonBase";
import Chip from "@mui/material/Chip";
import IconButton from "@mui/material/IconButton";
import LinearProgress from "@mui/material/LinearProgress";
import MenuItem from "@mui/material/MenuItem";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import { BadgeCheck, CalendarClock, Check, ClipboardClock, Eye, IndianRupee, Pencil, Phone, ReceiptText } from "lucide-react";
import { crmAPI } from "../services/api";
import { useFeedback } from "../components/Feedback";
import DataTable from "../components/DataTable";
import { LoadingState, SummaryCard, SummaryRow, WhatsAppIcon } from "../components/common";
import { FormDialog, Panel, StateChip, Used } from "../components/parts";
import { fmtDate } from "../utils/format";
import { BUZINGBEE, count, daysLeft, gstRate, PAID_BY, payDetails, planText, rupees, STATES_OF_INDIA, timeUsed, waLink } from "../utils/plan";
import PlanInvoice from "./PlanInvoice";

const TWO = { display: "grid", gap: 1.5, gridTemplateColumns: { xs: "minmax(0, 1fr)", lg: "repeat(2, minmax(0, 1fr))" }, alignItems: "start" };
const INCLUDED = ["Leads and pipeline", "Telecaller mobile app", "Call recording", "Leave and salary", "Reports and analytics", "Team roles and permissions"];

// A name and what it is, one under the other in a list
const Fact = ({ label, children }) => (
  <Stack direction="row" sx={{ justifyContent: "space-between", gap: 2, py: 1.25, borderTop: 1, borderColor: "divider", fontSize: 14.5 }}>
    <Box component="span" sx={{ color: "text.secondary", flexShrink: 0 }}>
      {label}
    </Box>
    <Box component="span" sx={{ fontWeight: 500, textAlign: "right", minWidth: 0, overflowWrap: "anywhere", whiteSpace: "pre-line" }}>
      {children}
    </Box>
  </Stack>
);

// BuzingBee on WhatsApp, with the message written, and by phone
const Contact = ({ text, label, sx }) => (
  <Stack direction={{ xs: "column", sm: "row" }} sx={{ gap: 1.5, ...sx }}>
    <Button variant="contained" size="large" startIcon={<WhatsAppIcon />} href={waLink(BUZINGBEE, text)} target="_blank" rel="noopener noreferrer">
      {label}
    </Button>
    <Button variant="outlined" size="large" startIcon={<Phone />} href={`tel:${BUZINGBEE.replace(/\s/g, "")}`}>
      {BUZINGBEE}
    </Button>
  </Stack>
);

const isOver = (c) => ["due", "ended"].includes(c.state);

// What they have now
function YourPlan({ c, extra }) {
  return (
    <Panel title={planText(c)} action={<StateChip state={c.state} />}>
      <Typography sx={{ fontSize: { xs: 22, sm: 26 }, fontWeight: 600, letterSpacing: "-0.02em" }}>
        {isOver(c) ? `Ended on ${fmtDate(c.endsAt)}` : `${count(daysLeft(c.endsAt), "day")} left`}
      </Typography>
      <LinearProgress variant="determinate" value={timeUsed(c.startsAt, c.endsAt)} aria-label="Time used" sx={{ height: 6, borderRadius: 999, bgcolor: "action.hover", mt: 1.5 }} />
      <Stack direction="row" sx={{ justifyContent: "space-between", mt: 0.75, mb: 2.5, fontSize: 13.5, color: "text.secondary" }}>
        <span>{fmtDate(c.startsAt)}</span>
        <span>{fmtDate(c.endsAt)}</span>
      </Stack>
      {c.plan === "start" && <Fact label="Price">{rupees(c.perMonth)} a month + GST</Fact>}
      {extra.count > 0 && <Fact label="Extra telecallers">{`${extra.count} at ${rupees(extra.price)} a month each + GST`}</Fact>}
      <Box sx={{ display: "grid", gap: 3, gridTemplateColumns: { sm: "1fr 1fr" }, pt: 2, borderTop: 1, borderColor: "divider" }}>
        <Used label="Telecallers" {...c.telecallers} />
        <Used label="Office logins" {...c.office} />
      </Box>
      <Box component="ul" sx={{ listStyle: "none", m: 0, mt: 2.5, p: 0, pt: 2, borderTop: 1, borderColor: "divider", display: "grid", gap: 1.25, gridTemplateColumns: { sm: "1fr 1fr" } }}>
        {INCLUDED.map((x) => (
          <Stack component="li" key={x} direction="row" sx={{ gap: 1, alignItems: "center", fontSize: 14.5 }}>
            <Box component={Check} size={17} aria-hidden sx={{ color: "success.main", flexShrink: 0 }} />
            {x}
          </Stack>
        ))}
      </Box>
    </Panel>
  );
}

// The lengths with their prices, and the bill for the one chosen. Buying goes through BuzingBee
function Renew({ c, terms }) {
  const [months, setMonths] = useState(c.months || 3);
  const t = terms.find((x) => x.months === months) || terms[0];
  const line = (label, value, sx) => (
    <Stack key={label} direction="row" sx={{ justifyContent: "space-between", gap: 2, py: 0.6, fontSize: 14.5, ...sx }}>
      <span>{label}</span>
      <span>{value}</span>
    </Stack>
  );
  return (
    <Panel title={c.plan === "trial" ? "Choose your plan" : "Renew your plan"}>
      <Box role="radiogroup" aria-label="For how long" sx={{ display: "grid", gap: 1.5, gridTemplateColumns: "1fr 1fr" }}>
        {terms.map((x) => {
          const on = x.months === t.months;
          return (
            <ButtonBase
              key={x.months}
              role="radio"
              aria-checked={on}
              onClick={() => setMonths(x.months)}
              sx={{
                display: "block",
                textAlign: "left",
                p: 1.75,
                borderRadius: 1.5,
                border: "1.5px solid",
                borderColor: on ? "primary.main" : "divider",
                bgcolor: on ? "color-mix(in srgb, var(--mui-palette-primary-main) 9%, #fff)" : "#fff",
                "&.Mui-focusVisible": { outline: "2px solid", outlineColor: "primary.dark", outlineOffset: 2 },
              }}
            >
              <Stack direction="row" sx={{ justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 0.5 }}>
                <Typography sx={{ fontWeight: 600, fontSize: 15.5 }}>{count(x.months, "month")}</Typography>
                {x.saves > 0 && <Chip size="small" color="success" label={`Save ${rupees(x.saves)}`} />}
              </Stack>
              <Typography color="text.secondary" sx={{ fontSize: 14, mt: 0.25 }}>
                {rupees(x.perMonth)} a month
              </Typography>
            </ButtonBase>
          );
        })}
      </Box>
      <Box sx={{ mt: 2 }}>
        {t.lines.map((l) => line(l.label, rupees(l.amount)))}
        {line(`GST ${gstRate(t)}%`, rupees(t.gst), { color: "text.secondary" })}
        {line("Total", rupees(t.total), { fontSize: 20, fontWeight: 600, borderTop: 1, borderColor: "divider", mt: 0.75, pt: 1.25 })}
        {line("Works until", fmtDate(t.until), { color: "text.secondary" })}
      </Box>
      <Contact
        text={`Hi BuzingBee, I want the CRM plan of ${count(t.months, "month")} for ${c.name}. Total with GST: ${rupees(t.total)}.`}
        label={c.plan === "trial" ? "Ask for this plan" : "Ask to renew"}
        sx={{ mt: 2 }}
      />
    </Panel>
  );
}

function BillingDialog({ billing, onClose, onDone }) {
  const { notify } = useFeedback();
  const [form, setForm] = useState(billing);
  const [errors, setErrors] = useState({});
  const set = (k) => (e) => {
    const value = k === "gstin" ? e.target.value.toUpperCase().trim() : e.target.value;
    // a GSTIN starts with its state
    const state = k === "gstin" && STATES_OF_INDIA[value.slice(0, 2)];
    setForm({ ...form, [k]: value, ...(state && { state }) });
    setErrors({ ...errors, [k]: undefined, ...(state && { state: undefined }) });
  };
  const field = (k, label, more) => <TextField label={label} value={form[k]} onChange={set(k)} error={Boolean(errors[k])} helperText={errors[k]} {...more} />;
  return (
    <FormDialog
      title="Billing details"
      onClose={onClose}
      onSave={async () => {
        try {
          await crmAPI.saveBilling(form);
        } catch (e) {
          setErrors(e.data?.fields || {});
          throw e;
        }
        await onDone();
        notify("Billing details saved", "success");
      }}
    >
      {field("name", "Business name", { required: true, slotProps: { htmlInput: { maxLength: 120 } } })}
      {field("gstin", "GSTIN (optional)", { slotProps: { htmlInput: { maxLength: 15 } } })}
      {field("address", "Address", { multiline: true, minRows: 2, slotProps: { htmlInput: { maxLength: 300 } } })}
      {field("state", "State", {
        select: true,
        children: Object.values(STATES_OF_INDIA)
          .sort()
          .map((s) => (
            <MenuItem key={s} value={s}>
              {s}
            </MenuItem>
          )),
      })}
    </FormDialog>
  );
}

// Their invoices, and who these are made out to
function Billing({ c, invoices, seller, onOpen, onEdit }) {
  const total = (list) => list.reduce((s, b) => s + b.total, 0);
  const paid = invoices.filter((b) => b.paidOn);
  const unpaid = invoices.filter((b) => !b.paidOn);
  const last = [...paid].sort((x, y) => new Date(y.paidOn) - new Date(x.paidOn))[0];
  const b = c.billing;
  return (
    <>
      <SummaryRow>
        <SummaryCard tone="green" icon={<IndianRupee />} label="Paid so far" value={rupees(total(paid))} sub={count(paid.length, "invoice")} />
        <SummaryCard tone="amber" icon={<ClipboardClock />} label="Not paid yet" value={rupees(total(unpaid))} sub={unpaid.length ? count(unpaid.length, "invoice") : "Nothing to pay"} />
        <SummaryCard tone="violet" icon={<BadgeCheck />} label="Last payment" value={last ? fmtDate(last.paidOn) : "None"} sub={last && [rupees(last.total), PAID_BY[last.method]].filter(Boolean).join(", ")} />
        <SummaryCard tone="blue" icon={<CalendarClock />} label={isOver(c) ? "Plan ended" : "Plan ends"} value={fmtDate(c.endsAt)} sub={isOver(c) ? "Renew to keep working" : `${count(daysLeft(c.endsAt), "day")} left`} />
      </SummaryRow>
      <DataTable
        rows={invoices}
        getRowId={(x) => x.id}
        onRowClick={onOpen}
        countLabel="invoices"
        columns={[
          { key: "number", label: "Invoice", mobile: "title", render: (x) => <Typography sx={{ fontWeight: 600, whiteSpace: "nowrap" }}>{x.number}</Typography>, value: (x) => x.number },
          { key: "date", label: "Date", value: (x) => x.date, render: (x) => fmtDate(x.date) },
          { key: "for", label: "For", value: (x) => x.lines.map((l) => l.label).join(" + ") },
          { key: "total", label: "Total with GST", align: "right", value: (x) => x.total, render: (x) => <strong>{rupees(x.total)}</strong> },
          {
            key: "status",
            label: "Status",
            value: (x) => (x.paidOn ? 1 : 0),
            render: (x) => <Chip size="small" color={x.paidOn ? "success" : "warning"} label={x.paidOn ? "Paid" : "Not paid"} />,
          },
        ]}
        actions={(x) => (
          <Tooltip title="See and download">
            <IconButton size="small" aria-label={`See invoice ${x.number}`} onClick={() => onOpen(x)}>
              <Eye />
            </IconButton>
          </Tooltip>
        )}
        empty={{ icon: <ReceiptText />, title: "No invoices yet", text: "One comes here when your plan starts." }}
      />
      <Box sx={{ ...TWO, alignItems: "stretch", mt: 1.5 }}>
        <Panel
          title="Billing details"
          action={
            <Button size="small" variant="outlined" startIcon={<Pencil size={15} />} onClick={onEdit}>
              Edit
            </Button>
          }
        >
          <Fact label="Business name">{b.name}</Fact>
          <Fact label="GSTIN">{b.gstin || "Not added"}</Fact>
          <Fact label="Address">{[b.address, b.state].filter(Boolean).join("\n") || "Not added"}</Fact>
        </Panel>
        <Panel title="How to pay" hint="Pay by UPI, bank transfer or cash. BuzingBee marks the invoice as paid.">
          {payDetails(seller).map(([label, value]) => (
            <Fact key={label} label={label}>
              {value}
            </Fact>
          ))}
          <Contact text={`Hi BuzingBee, I want to pay for the CRM of ${c.name}.`} label="Ask how to pay" sx={{ mt: 1 }} />
        </Panel>
      </Box>
    </>
  );
}

// The owner's plan and what was billed for it
export default function Plan() {
  const [params, setParams] = useSearchParams();
  const tab = params.get("tab") === "billing" ? "billing" : "subscription";
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [open, setOpen] = useState(null); // an invoice
  const [editing, setEditing] = useState(false);
  const load = useCallback(() => crmAPI.company().then(setData, (e) => setError(e.message)), []);
  useEffect(() => {
    load();
  }, [load]);
  if (error) return <Alert severity="error">{error}</Alert>;
  if (!data) return <LoadingState text="Loading your plan..." />;

  const { company: c, terms, extra, invoices, seller } = data;
  return (
    <Box>
      <ToggleButtonGroup
        exclusive
        value={tab}
        onChange={(_, v) => v && setParams(v === "billing" ? { tab: v } : {}, { replace: true })}
        aria-label="Plan and billing"
        sx={{ mb: 1.5, width: { xs: "100%", sm: "auto" }, "& button": { flex: { xs: 1, sm: "none" }, px: 2 } }}
      >
        <ToggleButton value="subscription">Subscription</ToggleButton>
        <ToggleButton value="billing">Billing</ToggleButton>
      </ToggleButtonGroup>
      {tab === "billing" ? (
        <Billing c={c} invoices={invoices} seller={seller} onOpen={setOpen} onEdit={() => setEditing(true)} />
      ) : (
        <Box sx={TWO}>
          <YourPlan c={c} extra={extra} />
          <Renew c={c} terms={terms} />
        </Box>
      )}
      {open && <PlanInvoice invoice={open} seller={seller} buyer={c.billing} onClose={() => setOpen(null)} />}
      {editing && <BillingDialog billing={c.billing} onClose={() => setEditing(false)} onDone={load} />}
    </Box>
  );
}
