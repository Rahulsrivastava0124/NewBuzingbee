import { useCallback, useEffect, useState } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import CircularProgress from "@mui/material/CircularProgress";
import IconButton from "@mui/material/IconButton";
import Link from "@mui/material/Link";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import Typography from "@mui/material/Typography";
import { ArrowUpRight, Check, Crown, Ellipsis, Phone, ReceiptText, Rocket, X, Zap } from "lucide-react";
import TextField from "../components/TextField";
import { crmAPI } from "../services/api";
import { useFeedback } from "../components/Feedback";
import DataTable from "../components/DataTable";
import { Modal } from "../components/Modal";
import { LoadingState, WhatsAppIcon } from "../components/common";
import { FormDialog, StateChip, Used } from "../components/parts";
import { fmtDate } from "../utils/format";
import { BUZINGBEE, count, daysLeft, gstRate, PAID_BY, payDetails, planText, rupees, STATES_OF_INDIA, timeUsed, waLink } from "../utils/plan";
import PlanInvoice from "./PlanInvoice";

// What a plan gives, a tick each; what it leaves to a bigger one is crossed out, and what isn't
// built yet says "Soon". items: { label, included, soon } (Backend/services/crmPlans.js)
const Ticks = ({ items, sx }) => (
  <Box component="ul" sx={{ listStyle: "none", m: 0, p: 0, display: "grid", gap: 1, ...sx }}>
    {items.map(({ label, included = true, soon }) => (
      <Stack component="li" key={label} direction="row" sx={{ gap: 1, alignItems: "center", fontSize: 14, minHeight: 22, ...(!included && { color: "text.disabled" }) }}>
        <Box component={included ? Check : X} size={16} role="img" aria-label={included ? "Included" : "Not included"} sx={{ color: included ? "success.main" : "text.disabled", flexShrink: 0 }} />
        {label}
        {included && soon && <Chip size="small" label="Soon" sx={{ height: 20 }} />}
      </Stack>
    ))}
  </Box>
);
// How each plan looks on its card
const LOOKS = {
  start: { icon: Zap, bg: "var(--blue-soft)", color: "#2563eb" },
  boost: { icon: Rocket, bg: "var(--amber-bg)", color: "var(--amber)" },
  grow: { icon: Crown, bg: "var(--green-soft)", color: "var(--green)" },
};
const TEL = `tel:${BUZINGBEE.replace(/\s/g, "")}`;
const outside = { target: "_blank", rel: "noopener noreferrer" };

const isOver = (c) => ["due", "ended"].includes(c.state);

// A part of the page: its name, what can be done with it, and its card
const Section = ({ title, action, onAction, main, children }) => (
  <Box component="section" sx={{ mb: 3 }}>
    <Stack direction="row" sx={{ justifyContent: "space-between", alignItems: "center", gap: 2, mb: 1, minHeight: 32 }}>
      <Typography component="h2" sx={{ fontSize: 18, fontWeight: 500 }}>
        {title}
      </Typography>
      {action && (
        <Button
          onClick={onAction}
          {...(main ? { variant: "contained", startIcon: <ArrowUpRight size={17} /> } : { size: "small", sx: { mr: -1, minWidth: 0, fontSize: 14.5, color: "var(--honey-text)" } })}
        >
          {action}
        </Button>
      )}
    </Stack>
    {children}
  </Box>
);

const Fact = ({ label, children }) => (
  <Box sx={{ display: "grid", gridTemplateColumns: { xs: "minmax(0, 2fr) minmax(0, 3fr)", sm: "240px minmax(0, 1fr)" }, gap: 2, py: 1.75, fontSize: 14.5, "& + &": { borderTop: 1, borderColor: "divider" } }}>
    <Box component="span" sx={{ color: "text.secondary" }}>
      {label}
    </Box>
    <Box component="span" sx={{ fontWeight: 500, overflowWrap: "anywhere", whiteSpace: "pre-line" }}>
      {children}
    </Box>
  </Box>
);

// What they have now: how long it still works, what it costs, and how much of it is used
function YourPlan({ c, extra }) {
  const over = isOver(c);
  const left = daysLeft(c.endsAt);
  const ring = { gridArea: "1 / 1" };
  return (
    <Paper sx={{ p: { xs: 2, sm: 2.5 } }}>
      <Stack direction="row" sx={{ justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 1 }}>
        <Stack direction="row" sx={{ alignItems: "center", gap: 1.25 }}>
          <Typography sx={{ fontSize: 16, fontWeight: 500 }}>{planText(c)}</Typography>
          <StateChip state={c.state} />
        </Stack>
        <Stack direction="row" sx={{ alignItems: "center", gap: 1, fontSize: 14.5, color: "text.secondary" }}>
          {over ? "Plan ended:" : "Plan ends:"}
          <Chip size="small" color={over ? "error" : "default"} label={fmtDate(c.endsAt)} sx={over ? undefined : { bgcolor: "color-mix(in srgb, var(--mui-palette-primary-main) 14%, var(--mix-bg))", color: "var(--honey-text)" }} />
        </Stack>
      </Stack>
      <Stack direction="row" sx={{ alignItems: "center", flexWrap: "wrap", gap: 2, mt: 2.5 }}>
        <Box sx={{ display: "grid", flexShrink: 0 }} aria-hidden>
          <CircularProgress variant="determinate" value={100} size={64} thickness={4.5} sx={{ ...ring, color: "action.hover" }} />
          <CircularProgress variant="determinate" value={over ? 0 : 100 - timeUsed(c.startsAt, c.endsAt)} size={64} thickness={4.5} sx={ring} />
        </Box>
        <Box sx={{ flex: "1 1 160px" }}>
          <Typography sx={{ fontSize: { xs: 26, sm: 32 }, fontWeight: 500, letterSpacing: "-0.02em", lineHeight: 1.2 }}>{over ? "No days left" : `${count(left, "day")} left`}</Typography>
          <Typography color="text.secondary" sx={{ fontSize: 14, mt: 0.25 }}>
            Started on {fmtDate(c.startsAt)}
          </Typography>
        </Box>
        <Box sx={{ textAlign: { sm: "right" } }}>
          <Typography sx={{ fontSize: { xs: 26, sm: 32 }, fontWeight: 500, letterSpacing: "-0.02em", lineHeight: 1.2 }}>
            {c.plan === "trial" ? "Free" : rupees(c.perMonth + extra.count * extra.price)}
          </Typography>
          {c.plan !== "trial" && (
            <Typography color="text.secondary" sx={{ fontSize: 14, mt: 0.25 }}>
              a month + GST{extra.count > 0 && `, with ${count(extra.count, "extra telecaller")}`}
            </Typography>
          )}
        </Box>
      </Stack>
      <Box sx={{ display: "grid", columnGap: 4, rowGap: 2, gridTemplateColumns: { sm: "1fr 1fr" }, mt: 3 }}>
        <Used label="Telecallers" {...c.telecallers} />
        <Used label="Office logins" {...c.office} />
      </Box>
      <Ticks items={c.features.filter((f) => f.included)} sx={{ mt: 2.5, pt: 2, borderTop: 1, borderColor: "divider", display: { sm: "flex" }, flexWrap: "wrap", columnGap: 3 }} />
      <Typography sx={{ mt: 2.5, pt: 2, borderTop: 1, borderColor: "divider", fontSize: 14.5 }}>
        Questions? Ask BuzingBee on{" "}
        <Link href={waLink(BUZINGBEE, `Hi BuzingBee, I have a question about the CRM plan of ${c.name}.`)} {...outside}>
          WhatsApp
        </Link>{" "}
        or call{" "}
        <Link href={TEL} sx={{ whiteSpace: "nowrap" }}>
          {BUZINGBEE}
        </Link>
      </Typography>
    </Paper>
  );
}

// One thing to do about the plan, under it: a bill to pay or a plan to renew
function Notice({ title, text, button, onClick }) {
  return (
    <Paper sx={{ px: { xs: 2, sm: 2.5 }, py: 2, mt: 1.5, display: "flex", alignItems: "center", flexWrap: "wrap", gap: 1.5 }}>
      <Box sx={{ flex: "1 1 0", minWidth: 180 }}>
        <Typography sx={{ fontSize: 16, fontWeight: 500 }}>{title}</Typography>
        <Typography color="text.secondary" sx={{ fontSize: 14 }}>
          {text}
        </Typography>
      </Box>
      <Button variant="contained" onClick={onClick} sx={{ width: { xs: "100%", sm: "auto" } }}>
        {button}
      </Button>
    </Paper>
  );
}

const LENGTHS = { 1: "Monthly", 3: "3 months", 6: "6 months", 12: "Annually" };

// One plan, at the length chosen above: what it costs, the way to get it, and what is in it.
// on: the card that stands out
function PlanCard({ p, t, on, current, action, onChoose }) {
  const look = LOOKS[p.key];
  const year = t.months === 12;
  return (
    <Paper sx={{ scrollSnapAlign: "start", ...(on && { borderColor: "primary.main", boxShadow: "inset 0 0 0 1px var(--mui-palette-primary-main)" }) }}>
      <Stack direction="row" sx={{ alignItems: "center", gap: 1.5, p: 2, borderBottom: 1, borderColor: "divider" }}>
        <Box sx={{ width: 40, height: 40, borderRadius: 1, display: "grid", placeItems: "center", flexShrink: 0, bgcolor: look.bg, color: look.color }}>
          <look.icon size={20} aria-hidden />
        </Box>
        <Typography component="h3" sx={{ flex: 1, fontSize: 16, fontWeight: 500, whiteSpace: "nowrap" }}>
          {p.name}
        </Typography>
        {current ? <Chip size="small" label="Current plan" /> : t.saves > 0 && <Chip size="small" color="success" label={`Save ${rupees(t.saves)}`} />}
      </Stack>
      <Box sx={{ p: 2 }}>
        <Typography sx={{ fontSize: 28, fontWeight: 500, letterSpacing: "-0.02em", lineHeight: 1.2 }}>
          {rupees(year ? t.subtotal : t.subtotal / t.months)}
          <Box component="span" sx={{ ml: 0.75, fontSize: 15, fontWeight: 500, letterSpacing: 0 }}>
            / {year ? "year" : "month"}
          </Box>
        </Typography>
        <Typography color="text.secondary" sx={{ mt: 0.5, fontSize: 14 }}>
          {year && `${rupees(t.subtotal / 12)} a month, `}
          {rupees(t.total)} {year ? "with GST" : "in all, with GST"}
        </Typography>
        <Button fullWidth variant={on ? "contained" : "outlined"} onClick={onChoose} sx={{ my: 2 }}>
          {action}
        </Button>
        <Ticks items={[{ label: count(p.telecallers, "telecaller") }, { label: count(p.officeLogins, "office login") }, ...p.features]} />
      </Box>
    </Paper>
  );
}

// The plans side by side (on a phone they go by sideways), at the length chosen on top. pick: the
// one that stands out. A price has their extra telecallers in it, as the total does
function PlansDialog({ c, plans, extra, pick, onChoose, onClose }) {
  const [months, setMonths] = useState(c.months || 1);
  const own = plans.findIndex((p) => p.key === c.plan); // -1 on a free trial
  return (
    <Modal
      wide="lg"
      onClose={onClose}
      title={
        <Stack direction={{ xs: "column", sm: "row" }} sx={{ alignItems: { sm: "center" }, justifyContent: "space-between", gap: 1.5 }}>
          Plans
          <ToggleButtonGroup
            exclusive
            value={months}
            onChange={(_, v) => v && setMonths(v)}
            aria-label="For how long"
            sx={{ flexWrap: "nowrap", width: { xs: "calc(100% + 32px)", sm: "auto" }, maxWidth: "none", "& .MuiToggleButton-root": { flex: { xs: "1 0 auto", sm: "none" }, px: { xs: 0.5, sm: 1.75 }, fontSize: { xs: 12.5, sm: 14 }, whiteSpace: "nowrap" } }}
          >
            {plans[0].terms.map((t) => (
              <ToggleButton key={t.months} value={t.months}>
                {LENGTHS[t.months]}
              </ToggleButton>
            ))}
          </ToggleButtonGroup>
        </Stack>
      }
    >
      <Box sx={{ display: "grid", gap: 1.5, gridAutoFlow: "column", gridAutoColumns: { xs: "92%", sm: "minmax(290px, 1fr)" }, overflowX: "auto", scrollSnapType: "x mandatory" }}>
        {plans.map((p, i) => (
          <PlanCard
            key={p.key}
            p={p}
            t={p.terms.find((t) => t.months === months)}
            on={p === pick}
            current={i === own}
            action={i === own ? "Renew" : own >= 0 && i > own ? "Upgrade" : "Choose"}
            onChoose={() => onChoose({ plan: p.key, months })}
          />
        ))}
      </Box>
      <Typography color="text.secondary" sx={{ mt: 1.5, fontSize: 14 }}>
        Need more telecallers? {rupees(extra.price)} a month + GST for each one, on any plan.{" "}
        <Link href={waLink(BUZINGBEE, `Hi BuzingBee, I need more telecallers in the CRM of ${c.name}.`)} {...outside}>
          Ask on WhatsApp
        </Link>
      </Typography>
    </Modal>
  );
}

const BillLine = ({ label, value, sx }) => (
  <Stack direction="row" sx={{ justifyContent: "space-between", gap: 2, py: 0.6, fontSize: 14.5, ...sx }}>
    <span>{label}</span>
    <span>{value}</span>
  </Stack>
);

// The bill for the plan and length they chose, or why it can't be taken yet. Buying goes through BuzingBee
function PlanBill({ c, p, t, onClose }) {
  const { bill } = t;
  const what = `${p.name} plan, ${count(t.months, "month")}`;
  return (
    <Modal title={p.key === c.plan ? `Renew ${what}` : what} onClose={onClose}>
      {bill ? (
        <>
          {bill.lines.map((l) => (
            <BillLine key={l.label} label={l.label} value={rupees(l.amount)} />
          ))}
          <BillLine label={`GST ${gstRate(bill)}%`} value={rupees(bill.gst)} sx={{ color: "text.secondary" }} />
          <BillLine label="Total" value={rupees(bill.total)} sx={{ fontSize: 20, fontWeight: 500, borderTop: 1, borderColor: "divider", mt: 0.75, pt: 1.25 }} />
          <BillLine label="Works until" value={fmtDate(t.until)} sx={{ color: "text.secondary" }} />
        </>
      ) : (
        <Typography>{t.error}.</Typography>
      )}
      <Stack direction={{ xs: "column", sm: "row" }} sx={{ gap: 1.5, mt: 2.5 }}>
        <Button
          variant="contained"
          startIcon={<WhatsAppIcon />}
          href={waLink(BUZINGBEE, `Hi BuzingBee, I want the CRM ${what}, for ${c.name}.${bill ? ` Total with GST: ${rupees(bill.total)}.` : ""}`)}
          {...outside}
        >
          {bill ? "Ask for this plan" : "Ask BuzingBee"}
        </Button>
        <Button variant="outlined" startIcon={<Phone />} href={TEL}>
          {BUZINGBEE}
        </Button>
      </Stack>
    </Modal>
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

// What can be done with one invoice
function InvoiceMenu({ invoice, name, onOpen }) {
  const [anchor, setAnchor] = useState(null);
  const close = () => setAnchor(null);
  return (
    <>
      <IconButton size="small" aria-haspopup="menu" aria-label={`Options for invoice ${invoice.number}`} onClick={(e) => setAnchor(e.currentTarget)}>
        <Ellipsis />
      </IconButton>
      <Menu anchorEl={anchor} open={Boolean(anchor)} onClose={close}>
        <MenuItem
          onClick={() => {
            close();
            onOpen(invoice);
          }}
        >
          See and download
        </MenuItem>
        {!invoice.paidOn && (
          <MenuItem component="a" href={waLink(BUZINGBEE, `Hi BuzingBee, I want to pay invoice ${invoice.number} of ${rupees(invoice.total)} for the CRM of ${name}.`)} {...outside} onClick={close}>
            Ask how to pay
          </MenuItem>
        )}
      </Menu>
    </>
  );
}

// The plan to point at: the next bigger one; their own again when it is over or already the biggest
const pickFor = (c, plans) => {
  const own = plans.findIndex((p) => p.key === c.plan);
  if (own < 0) return plans[1];
  return isOver(c) ? plans[own] : plans[own + 1] || plans[own];
};

// The owner's plan, how it is paid, and what was billed for it
export default function Plan() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [open, setOpen] = useState(null); // an invoice
  const [editing, setEditing] = useState(false);
  const [showPlans, setShowPlans] = useState(false);
  const [choosing, setChoosing] = useState(null); // { plan, months }: the bill for it, over the plans
  const load = useCallback(() => crmAPI.company().then(setData, (e) => setError(e.message)), []);
  useEffect(() => {
    load();
  }, [load]);
  if (error) return <Alert severity="error">{error}</Alert>;
  if (!data) return <LoadingState text="Loading your plan..." />;

  const { company: c, plans, extra, invoices, seller } = data;
  const b = c.billing;
  const unpaid = invoices.filter((x) => !x.paidOn);
  const last = invoices.filter((x) => x.paidOn).sort((x, y) => new Date(y.paidOn) - new Date(x.paidOn))[0];
  const payTo = payDetails(seller);
  const pick = pickFor(c, plans);
  const chosen = choosing && plans.find((p) => p.key === choosing.plan);
  return (
    <Box sx={{ pt: 0.5 }}>
      <Section title="Subscription" main action={pick.key === c.plan ? "Renew plan" : "Upgrade plan"} onAction={() => setShowPlans(true)}>
        <YourPlan c={c} extra={extra} />
        {unpaid.length > 0 && (
          <Notice
            title={`${rupees(unpaid.reduce((sum, x) => sum + x.total, 0))} to pay`}
            text={unpaid.length === 1 ? `Invoice ${unpaid[0].number} of ${fmtDate(unpaid[0].date)}` : `${unpaid.length} invoices, the oldest of ${fmtDate(unpaid.at(-1).date)}`}
            button="See invoice"
            onClick={() => setOpen(unpaid.at(-1))}
          />
        )}
        {isOver(c) && (
          <Notice
            title={c.state === "ended" ? "Renew to start again" : "Renew to keep working"}
            text={c.state === "ended" ? "You can still see everything. Adding and editing start again once it is renewed." : "Renew it this week to keep working without a break."}
            button="Renew"
            onClick={() => (c.plan === "trial" ? setShowPlans(true) : setChoosing({ plan: c.plan, months: c.months }))}
          />
        )}
      </Section>

      <Section title="Payment information" action="Edit" onAction={() => setEditing(true)}>
        <Paper sx={{ px: { xs: 2, sm: 2.5 }, py: 0.5 }}>
          <Fact label="Last payment">{last ? [rupees(last.total), PAID_BY[last.method], fmtDate(last.paidOn)].filter(Boolean).join(", ") : "None yet"}</Fact>
          <Fact label="Billed to">{b.name}</Fact>
          <Fact label="GSTIN">{b.gstin || "Not added"}</Fact>
          <Fact label="Address">{[b.address, b.state].filter(Boolean).join("\n") || "Not added"}</Fact>
          <Fact label="Pay BuzingBee at">
            {payTo.length ? (
              payTo.map(([label, value]) => `${label}: ${value}`).join("\n")
            ) : (
              <Link href={waLink(BUZINGBEE, `Hi BuzingBee, I want to pay for the CRM of ${c.name}.`)} {...outside}>
                Ask on WhatsApp
              </Link>
            )}
          </Fact>
        </Paper>
      </Section>

      <Section title="Billing history">
        <DataTable
          rows={invoices}
          getRowId={(x) => x.id}
          onRowClick={setOpen}
          countLabel="invoices"
          columns={[
            { key: "number", label: "Invoice", value: (x) => x.number, render: (x) => <Box component="span" sx={{ color: "text.secondary", whiteSpace: "nowrap" }}>{x.number}</Box> },
            {
              key: "for",
              label: "For",
              mobile: "title",
              value: (x) => x.lines.filter((l) => l.amount > 0).map((l) => l.label).join(" + "),
              render: (x) => <Typography sx={{ fontWeight: 500, fontSize: 14.5 }}>{x.lines.filter((l) => l.amount > 0).map((l) => l.label).join(" + ")}</Typography>,
            },
            { key: "date", label: "Date", value: (x) => x.date, render: (x) => fmtDate(x.date) },
            { key: "total", label: "Total with GST", align: "right", value: (x) => x.total, render: (x) => rupees(x.total) },
            {
              key: "status",
              label: "Status",
              value: (x) => (x.paidOn ? 1 : 0),
              render: (x) => <Chip size="small" color={x.paidOn ? "success" : "warning"} label={x.paidOn ? "Paid" : "Not paid"} />,
            },
          ]}
          actions={(x) => <InvoiceMenu invoice={x} name={c.name} onOpen={setOpen} />}
          empty={{ icon: <ReceiptText />, title: "No invoices yet", text: "One comes here when your plan starts." }}
        />
      </Section>

      {showPlans && <PlansDialog c={c} plans={plans} extra={extra} pick={pick} onChoose={setChoosing} onClose={() => setShowPlans(false)} />}
      {chosen && <PlanBill c={c} p={chosen} t={chosen.terms.find((t) => t.months === choosing.months)} onClose={() => setChoosing(null)} />}
      {open && <PlanInvoice invoice={open} seller={seller} buyer={b} contact={c.contact} onClose={() => setOpen(null)} />}
      {editing && <BillingDialog billing={b} onClose={() => setEditing(false)} onDone={load} />}
    </Box>
  );
}
