import { useState } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import ButtonBase from "@mui/material/ButtonBase";
import Checkbox from "@mui/material/Checkbox";
import Chip from "@mui/material/Chip";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import IconButton from "@mui/material/IconButton";
import LinearProgress from "@mui/material/LinearProgress";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import Typography from "@mui/material/Typography";
import { Minus, Plus } from "lucide-react";
import { PageHeader } from "../../components/common";
import { useFeedback } from "../../components/Feedback";
import { companyAPI } from "../../services/api";
import { fmtDate, toInputDate } from "../finance/format";
import { count, newPayment, PAID_BY, paymentToApi, rupees, STATES } from "./plan";

// A line about the page, one main action, then the content. title: for the top bar
export const Page = ({ title, sub, action, children }) => (
  <Box>
    <PageHeader title={title} subtitle={sub} actions={action} />
    {children}
  </Box>
);

export const StateChip = ({ state }) => <Chip size="small" color={STATES[state]?.color} label={STATES[state]?.label || state} />;

// "3 of 5" with a bar; no bar where there is no limit
export function Used({ label, used, max }) {
  return (
    <Box>
      <Stack direction="row" sx={{ justifyContent: "space-between", mb: 0.75 }}>
        <Typography sx={{ fontSize: 14.5 }}>{label}</Typography>
        <Typography sx={{ fontSize: 14.5, fontWeight: 600 }}>{max == null ? used : `${used} of ${max}`}</Typography>
      </Stack>
      {max != null && (
        <LinearProgress
          variant="determinate"
          aria-label={label}
          value={Math.min(100, (used / Math.max(1, max)) * 100)}
          sx={{ height: 6, borderRadius: 999, bgcolor: "action.hover" }}
        />
      )}
    </Box>
  );
}

export function Stepper({ value, onChange, min = 0, max = 200, label }) {
  const set = (n) => onChange(Math.min(max, Math.max(min, n)));
  const button = { width: 40, height: 40, border: 1, borderColor: "divider" };
  return (
    <Stack direction="row" role="group" aria-label={label} sx={{ alignItems: "center", gap: 0.5, flexShrink: 0 }}>
      <IconButton onClick={() => set(value - 1)} disabled={value <= min} aria-label={`Fewer: ${label}`} sx={button}>
        <Minus size={16} />
      </IconButton>
      <Typography aria-live="polite" sx={{ minWidth: 40, textAlign: "center", fontWeight: 600, fontSize: 16 }}>
        {value}
      </Typography>
      <IconButton onClick={() => set(value + 1)} disabled={value >= max} aria-label={`More: ${label}`} sx={button}>
        <Plus size={16} />
      </IconButton>
    </Stack>
  );
}

// One of a few big choices, side by side
export function Choice({ on, onClick, title, text, children }) {
  return (
    <ButtonBase
      role="radio"
      aria-checked={on}
      onClick={onClick}
      sx={{
        flex: 1,
        display: "block",
        textAlign: "left",
        p: 2,
        borderRadius: 1.5,
        border: "1.5px solid",
        borderColor: on ? "primary.main" : "divider",
        bgcolor: on ? "color-mix(in srgb, var(--mui-palette-primary-main) 9%, #fff)" : "#fff",
        "&:hover": { borderColor: on ? "primary.main" : "#d4d4d8" },
        "&.Mui-focusVisible": { outline: "2px solid", outlineColor: "primary.dark", outlineOffset: 2 },
      }}
    >
      <Typography sx={{ fontWeight: 600, fontSize: 15.5 }}>{title}</Typography>
      {text && (
        <Typography color="textSecondary" sx={{ fontSize: 14, mt: 0.25 }}>
          {text}
        </Typography>
      )}
      {children}
    </ButtonBase>
  );
}

// What each plan has room for, side by side. first: a choice before them
export function PlanChoices({ plans, value, onChange, first }) {
  return (
    <Box role="radiogroup" aria-label="Plan" sx={{ display: "grid", gap: 1.5, gridTemplateColumns: { xs: "minmax(0, 1fr)", sm: `repeat(${first ? 2 : plans.list.length}, minmax(0, 1fr))` } }}>
      {first}
      {plans.list.map((p) => (
        <Choice key={p.key} on={value === p.key} onClick={() => onChange(p.key)} title={p.name} text={`${count(p.telecallers, "telecaller")}, ${p.officeLogins} office logins`} />
      ))}
    </Box>
  );
}

// plan: the key of the one whose prices these are
export function MonthChoices({ plans, plan, value, onChange, none }) {
  const { terms } = plans.list.find((p) => p.key === plan);
  return (
    <Box
      role="radiogroup"
      aria-label="For how long"
      sx={{ display: "grid", gap: 1.5, gridTemplateColumns: { xs: "1fr 1fr", sm: `repeat(${terms.length}, 1fr)` } }}
    >
      {terms.map((t) => (
        <Choice key={t.months} on={value === t.months} onClick={() => onChange(t.months)} title={count(t.months, "month")} text={`${rupees(t.perMonth)}/month`} />
      ))}
      {none && (
        <Box sx={{ gridColumn: "1 / -1", display: "flex" }}>
          <Choice on={!value} onClick={() => onChange(0)} title={none.title} text={none.text} />
        </Box>
      )}
    </Box>
  );
}

// A line of a form with its control at the right
export const Row = ({ title, text, children }) => (
  <Stack direction="row" sx={{ alignItems: "center", justifyContent: "space-between", gap: 2, py: 1.5, borderTop: 1, borderColor: "divider" }}>
    <Box sx={{ minWidth: 0 }}>
      <Typography sx={{ fontWeight: 500 }}>{title}</Typography>
      <Typography color="textSecondary" sx={{ fontSize: 14 }}>
        {text}
      </Typography>
    </Box>
    {children}
  </Stack>
);

export const ExtraTelecallers = ({ plans, order, onChange, included }) => (
  <Row title="Extra telecallers" text={`${included} ${rupees(plans.extraTelecaller)} a month for each one more.`}>
    <Stepper label="Extra telecallers" value={order.extraTelecallers} onChange={(extraTelecallers) => onChange({ ...order, extraTelecallers })} />
  </Row>
);

// Work BuzingBee does once
export function OneTime({ plans, order, onChange }) {
  const tick = (key, text) => (
    <Row title={plans.oneTime[key].label} text={`${rupees(plans.oneTime[key].price)} once. ${text}`}>
      <Checkbox
        checked={order[key]}
        onChange={(e) => onChange({ ...order, [key]: e.target.checked })}
        slotProps={{ input: { "aria-label": plans.oneTime[key].label } }}
      />
    </Row>
  );
  return (
    <Box>
      {tick("telecallerSetup", "We set up their telecallers and phones.")}
      {tick("whatsappSetup", "We connect their WhatsApp number.")}
      <Row title="WhatsApp templates" text={`${rupees(plans.oneTime.template.price)} each. We write them and get them approved.`}>
        <Stepper label="WhatsApp templates" max={100} value={order.templates} onChange={(templates) => onChange({ ...order, templates })} />
      </Row>
    </Box>
  );
}

// The bill as it will be made: a paper slip beside the form
export function Bill({ quote, note, gstPct, children }) {
  const line = (label, amount, sx) => (
    <Stack key={label} direction="row" sx={{ justifyContent: "space-between", gap: 2, py: 0.6, fontSize: 15, ...sx }}>
      <span>{label}</span>
      <span style={{ whiteSpace: "nowrap" }}>{rupees(amount)}</span>
    </Stack>
  );
  return (
    <Paper sx={{ p: 3 }} aria-live="polite">
      <Typography component="h2" sx={{ fontSize: 17, fontWeight: 600, mb: 1.5 }}>
        Bill
      </Typography>
      {quote ? (
        <>
          {quote.lines.map((l) => line(l.label, l.amount))}
          <Box sx={{ borderTop: "1.5px dashed", borderColor: "divider", my: 1.25 }} />
          {line(`GST ${gstPct}%`, quote.gst, { color: "text.secondary" })}
          {line("Total", quote.total, { fontSize: 22, fontWeight: 600, letterSpacing: "-0.01em", pt: 1 })}
        </>
      ) : (
        <Typography color="textSecondary">{note}</Typography>
      )}
      {children && <Box sx={{ mt: 2.5 }}>{children}</Box>}
    </Paper>
  );
}

// A dialog with one form: closes on its own after onSave, shows the server's words if it fails
export function FormDialog({ title, save = "Save", busyLabel = "Saving...", disabled, onSave, onClose, width = "xs", children }) {
  const { notify } = useFeedback();
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await onSave();
      onClose();
    } catch (err) {
      if (!err.data?.fields) notify(err.message, "error");
      setBusy(false);
    }
  };
  return (
    <Dialog open onClose={busy ? undefined : onClose} maxWidth={width} slotProps={{ paper: { component: "form", onSubmit: submit, noValidate: true } }}>
      <DialogTitle>{title}</DialogTitle>
      <DialogContent>
        <Stack spacing={2.5} sx={{ pt: 1 }}>
          {children}
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5 }}>
        <Button color="inherit" onClick={onClose} disabled={busy}>
          Cancel
        </Button>
        <Button type="submit" variant="contained" disabled={busy || disabled}>
          {busy ? busyLabel : save}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

// How and when the money came in. value: null (not yet, only with `later`) or { method, reference, paidOn }
export function Payment({ value, onChange, later }) {
  const set = (k) => (e) => onChange({ ...value, [k]: e.target.value });
  const pick = (_, method) => method && onChange(method === "later" ? null : { ...(value || newPayment()), method });
  return (
    <Stack spacing={2}>
      <Box>
        <Typography sx={{ fontWeight: 600, fontSize: 14.5, mb: 1 }}>{later ? "Have they paid?" : "How did they pay?"}</Typography>
        <ToggleButtonGroup
          exclusive
          fullWidth
          value={value?.method || "later"}
          onChange={pick}
          aria-label="Payment"
          sx={{ flexWrap: "nowrap", "& .MuiToggleButton-root": { px: 1, whiteSpace: "nowrap" } }}
        >
          {later && <ToggleButton value="later">Not yet</ToggleButton>}
          <ToggleButton value="online">Online</ToggleButton>
          <ToggleButton value="cash">Cash</ToggleButton>
        </ToggleButtonGroup>
        {!value && (
          <Typography color="textSecondary" sx={{ fontSize: 13.5, mt: 1, textWrap: "balance" }}>
            They can still sign in. The bill waits under Not paid.
          </Typography>
        )}
      </Box>
      {value && (
        <TextField
          type="date"
          label="Paid on"
          value={value.paidOn}
          onChange={set("paidOn")}
          slotProps={{ inputLabel: { shrink: true }, htmlInput: { max: toInputDate() } }}
        />
      )}
      {value?.method === "online" && <TextField label="UPI or bank reference (optional)" value={value.reference} onChange={set("reference")} />}
    </Stack>
  );
}

// In place of Payment for BuzingBee's own company; the server does the same
export const PaidInCash = () => (
  <Typography color="textSecondary" sx={{ fontSize: 14.5 }}>
    Marked as paid in cash, today.
  </Typography>
);

// "Paid 30 Dec 2026, cash", with the reference number on hover
export const Paid = ({ bill }) => (
  <Typography title={bill.reference ? `Reference: ${bill.reference}` : undefined} sx={{ fontSize: 14, color: "success.main", fontWeight: 500, textAlign: "right", flexShrink: 0 }}>
    Paid {fmtDate(bill.paidOn)}
    {PAID_BY[bill.method] && `, ${PAID_BY[bill.method]}`}
  </Typography>
);

export const Resumes = () => (
  <Typography color="textSecondary" sx={{ fontSize: 13.5, mt: 1.5 }}>
    They are paused now. This lets them sign in again.
  </Typography>
);

export function MarkPaid({ bill, company, onClose, onDone }) {
  const [payment, setPayment] = useState(newPayment);
  return (
    <FormDialog
      title={`${rupees(bill.total)} from ${company.name}`}
      save="Mark as paid"
      onClose={onClose}
      onSave={async () => {
        await companyAPI.markPaid(bill.company, bill.id, paymentToApi(payment));
        await onDone();
      }}
    >
      <Payment value={payment} onChange={setPayment} />
      {bill.months > 0 && company.state === "paused" && <Resumes />}
    </FormDialog>
  );
}
