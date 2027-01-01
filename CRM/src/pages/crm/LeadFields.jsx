import { useId, useRef, useState } from "react";
import Box from "@mui/material/Box";
import Checkbox from "@mui/material/Checkbox";
import FormControlLabel from "@mui/material/FormControlLabel";
import InputAdornment from "@mui/material/InputAdornment";
import MenuItem from "@mui/material/MenuItem";
import Stack from "@mui/material/Stack";
import Switch from "@mui/material/Switch";
import Typography from "@mui/material/Typography";
import { Briefcase, Building2, CalendarCheck, CircleAlert, Mail, Megaphone, MessageCircle, Phone, StickyNote, Tag, Thermometer, User } from "lucide-react";
import TextField from "../../components/TextField";
import DateField from "../../components/DateField";
import { dateToApi, toInputDate } from "../../utils/format";
import { BUDGET_TYPES, INTEREST_LEVELS, TEMPERATURES, toInputDateTime, YES_WHERE } from "./labels";
import { useLeadOptions } from "./useLeadOptions";

const FULL = { gridColumn: "1 / -1" };
const NARROW_FULL = { gridColumn: { xs: "1 / -1", sm: "auto" } };
const INPUT = {
  "& .MuiInputBase-root, & .MuiPickersInputBase-root": { fontSize: 14, minHeight: 40 },
  // who may only look still has to read it
  "& .MuiInputBase-input.Mui-disabled, & .MuiPickersInputBase-root.Mui-disabled": { color: "text.primary", WebkitTextFillColor: "currentcolor" },
};
const empty = (disabled) => <Box component="span" sx={{ color: "text.disabled" }}>{disabled ? "—" : "Select"}</Box>;

const WRONG = { email: "Not an email address", url: "Not a web address" };
// In the gap under the field, so nothing moves away from the click that left it
const ERROR = { position: "absolute", top: "100%", left: 0, right: 0, m: 0, lineHeight: "16px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" };

function Cell({ icon, label, id, required, sx, children }) {
  const Icon = icon;
  return (
    <Box sx={{ minWidth: 0, ...sx }}>
      <Stack direction="row" spacing={0.75} sx={{ alignItems: "center", mb: 0.75 }}>
        <Icon size={14} color="#6b7280" />
        <Typography component="label" id={`${id}-label`} htmlFor={id} noWrap sx={{ fontSize: 12, fontWeight: 500, color: "text.secondary" }}>
          {label}
          {required && (
            <Box component="span" aria-hidden sx={{ color: "error.main" }}>
              {" *"}
            </Box>
          )}
        </Typography>
      </Stack>
      {children}
    </Box>
  );
}

// What is typed is kept here until it is saved: on leaving the field, or with Enter. Escape puts
// back what was there. What could not be saved stays in the field, marked red
function TextCell({ icon, label, value, onSave, disabled, type = "text", multiline, required, rupees, sx }) {
  const id = useId();
  const [draft, setDraft] = useState(null);
  const [error, setError] = useState("");
  const saved = String(value ?? "");

  const save = async (e) => {
    if (draft === null) return;
    if (!e.target.validity.valid) return setError(e.target.validity.valueMissing ? "Can't be empty" : WRONG[type] || "Numbers only");
    const next = rupees ? draft.replace(/[₹,\s]/g, "") : draft.trim();
    if (next === (rupees ? saved.replace(/,/g, "") : saved)) {
      setDraft(null);
      return setError("");
    }
    const failed = await onSave(next);
    setError(failed || "");
    if (!failed) setDraft((now) => (now === draft ? null : now)); // unless more was typed meanwhile
  };
  const onKeyDown = (e) => {
    if (e.key === "Enter" && !multiline) e.target.blur();
    if (e.key === "Escape" && draft !== null) {
      e.stopPropagation(); // the panel stays open
      setDraft(null);
      setError("");
    }
  };

  return (
    <Cell icon={icon} label={label} id={id} required={required} sx={sx}>
      <TextField
        id={id}
        type={type}
        multiline={multiline}
        placeholder={disabled ? "—" : "Add"}
        value={draft ?? saved}
        disabled={disabled}
        error={Boolean(error)}
        helperText={error}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={save}
        onKeyDown={onKeyDown}
        sx={INPUT}
        slotProps={{
          formHelperText: { sx: ERROR, title: error },
          htmlInput: {
            required,
            maxLength: multiline ? 2000 : 500,
            title: draft === null && !multiline ? saved : undefined,
            ...(rupees && { inputMode: "decimal", pattern: "[₹\\d,\\s]*(\\.\\d*)?" }),
          },
          input: rupees ? { startAdornment: <InputAdornment position="start">₹</InputAdornment> } : undefined,
        }}
      />
    </Cell>
  );
}

const rupeesText = (n) => (n == null ? "" : Number(n).toLocaleString("en-IN", { maximumFractionDigits: 2 }));

// Picks from a list ({ value: label }) and saves at once. A value that has left the list stays
function PickCell({ icon, label, value, items, onSave, disabled, canClear, required, sx }) {
  const id = useId();
  const all = value && !items[value] ? { [value]: value, ...items } : items;
  return (
    <Cell icon={icon} label={label} id={id} required={required} sx={sx}>
      <TextField
        select
        id={id}
        value={value || ""}
        disabled={disabled}
        onChange={(e) => onSave(e.target.value)}
        sx={INPUT}
        slotProps={{ select: { displayEmpty: true, renderValue: (v) => all[v] || empty(disabled), SelectDisplayProps: { "aria-labelledby": `${id}-label ${id}` } } }}
      >
        {canClear && !required && value && <MenuItem value="">None</MenuItem>}
        {Object.entries(all).map(([v, l]) => (
          <MenuItem key={v} value={v}>
            {l}
          </MenuItem>
        ))}
      </TextField>
    </Cell>
  );
}

// Several from the list: saved together when the list closes
function PickManyCell({ icon, label, value, items, onSave, disabled, required, sx }) {
  const id = useId();
  const [draft, setDraft] = useState(null);
  const picked = draft ?? value;
  const names = picked.map((v) => items[v] || v).join(", ");
  const save = async () => {
    if (draft && [...draft].sort().join() !== [...value].sort().join()) await onSave(draft);
    setDraft(null);
  };
  return (
    <Cell icon={icon} label={label} id={id} required={required} sx={sx}>
      <TextField
        select
        id={id}
        value={picked}
        disabled={disabled}
        onChange={(e) => setDraft(e.target.value)}
        title={names}
        sx={INPUT}
        slotProps={{ select: { multiple: true, displayEmpty: true, onClose: save, renderValue: () => names || empty(disabled), SelectDisplayProps: { "aria-labelledby": `${id}-label ${id}` } } }}
      >
        {Object.entries(items).map(([v, l]) => (
          <MenuItem key={v} value={v}>
            <Checkbox size="small" checked={picked.includes(v)} sx={{ py: 0 }} />
            {l}
          </MenuItem>
        ))}
      </TextField>
    </Cell>
  );
}

// Saved when the calendar closes or the field is left; a half-typed date changes nothing
function DateCell({ icon, label, value, onSave, disabled, time, required, sx }) {
  const id = useId();
  const saved = value ? (time ? toInputDateTime(value) : toInputDate(value)) : "";
  const [draft, setDraft] = useState(null);
  const latest = useRef(null); // picking a day also closes the calendar, before the next render
  const open = useRef(false);
  const change = (next) => {
    latest.current = next;
    setDraft(next);
  };
  const save = async () => {
    const next = latest.current;
    if (next === null) return;
    latest.current = null;
    if (next !== saved) await onSave(!next ? null : time ? new Date(next).toISOString() : dateToApi(next));
    if (latest.current === null) setDraft(null);
  };
  const leave = (e) => {
    if (open.current || e.currentTarget.contains(e.relatedTarget)) return;
    // one part rubbed out reads as no date at all: only a field that is really empty clears it
    if (latest.current === "" && e.currentTarget.querySelector("input")?.value) change(null);
    save();
  };
  return (
    <Cell icon={icon} label={label} id={id} required={required} sx={sx}>
      <Box onBlur={leave}>
        <DateField
          time={time}
          size="small"
          labelledBy={`${id}-label`}
          value={draft ?? saved}
          disabled={disabled}
          onChange={(e) => !e.target.wrong && change(e.target.value)}
          onOpen={() => {
            open.current = true;
          }}
          onClose={() => {
            open.current = false;
            save();
          }}
          sx={{ width: "100%", ...INPUT }}
        />
      </Box>
    </Cell>
  );
}

// Every detail of a lead, each one a field that is filled in where it stands: nothing to open
// and no Save button. `onSave(changes, label)` gives back what went wrong, or nothing.
// `more`: also the ones that are needed less often. Names, a star on the required ones and what is
// left out are the company's (Settings → Lead fields).
export default function LeadFields({ lead, more, disabled, onSave, onNotQualified }) {
  const { sources, industries, lostReasons, products, lists, words, builtin, shows } = useLeadOptions();
  const services = lead.services || [];
  const budget = { type: lead.budget?.type || "unknown", amount: lead.budget?.amount ?? null };
  const at = (label, key) => ({ label, disabled, value: lead[key], onSave: (v) => onSave({ [key]: v }, label) });
  // one that every lead comes with: make(its label, value ...), or nothing where it was taken away
  const field = (key, make) => shows(key, key === "budget" ? budget.amount : lead[key]) && make({ ...at(builtin(key).label, key), required: builtin(key).required });
  // further down, unless it has to be filled in
  const later = (key, make) => (more || builtin(key).required) && field(key, make);

  const own = (f) => {
    const props = { icon: Tag, label: f.label, disabled, required: f.required, value: lead.custom?.[f.value], onSave: (v) => onSave({ custom: { [f.value]: v ?? "" } }, f.label) };
    if (f.type === "date") return <DateCell key={f.value} {...props} />;
    if (f.type === "dropdown") return <PickCell key={f.value} {...props} canClear items={Object.fromEntries(f.options.map((o) => [o, o]))} />;
    return <TextCell key={f.value} {...props} type={{ email: "email", phone: "tel", url: "url" }[f.type]} />;
  };

  return (
    <Box sx={{ display: "grid", gridTemplateColumns: { xs: "repeat(2, minmax(0, 1fr))", sm: "repeat(3, minmax(0, 1fr))" }, columnGap: { xs: 1.5, sm: 2 }, rowGap: 2.25 }}>
      {field("businessName", (f) => <TextCell icon={Building2} {...f} sx={NARROW_FULL} />)}
      {field("contactPerson", (f) => <TextCell icon={User} {...f} />)}
      {field("phone", (f) => <TextCell icon={Phone} {...f} type="tel" />)}
      {field("email", (f) => <TextCell icon={Mail} {...f} type="email" sx={NARROW_FULL} />)}
      {field("industry", (f) => <PickCell icon={Briefcase} {...f} items={industries} canClear />)}
      {field("source", (f) => <PickCell icon={Tag} {...f} items={sources} />)}
      {field("temperature", (f) => (
        <PickCell icon={Thermometer} {...f} items={TEMPERATURES} onSave={(v) => (v === "not-qualified" ? onNotQualified() : f.onSave(v))} />
      ))}
      {field("services", (f) => (
        <PickManyCell
          icon={Tag}
          {...f}
          value={services}
          // retired ones can't be picked, but stay on the leads that have them
          items={Object.fromEntries(lists.products.filter((p) => !p.archived || services.includes(p.value)).map((p) => [p.value, products[p.value]]))}
        />
      ))}
      {field("interest", (f) => <PickCell icon={Tag} {...f} items={INTEREST_LEVELS} canClear />)}
      {lead.temperature === "not-qualified" && <TextCell icon={CircleAlert} {...at("Why not qualified?", "disqualifyReason")} required sx={FULL} />}
      {lead.stage === "lost" && <PickCell icon={CircleAlert} {...at(words.reason, "lostReason")} items={lostReasons} sx={FULL} />}
      {/* the company's own */}
      {lists.fields.filter((f) => !f.archived || (lead.custom?.[f.value] ?? "") !== "").map(own)}
      {later("budget", (f) => (
        <>
          <TextCell
            icon={Tag}
            {...f}
            rupees
            value={rupeesText(budget.amount)}
            onSave={(amount) => onSave({ budget: { type: budget.type === "unknown" && amount ? "estimated" : budget.type, amount } }, f.label)}
          />
          <PickCell icon={Tag} label={`${f.label} type`} disabled={disabled} value={budget.type} items={BUDGET_TYPES} onSave={(type) => onSave({ budget: { ...budget, type } }, `${f.label} type`)} />
        </>
      ))}
      {later("proposalValue", (f) => <TextCell icon={Tag} {...f} value={rupeesText(lead.proposalValue)} rupees />)}
      {later("decisionMaker", (f) => <TextCell icon={User} {...f} />)}
      {later("meetingAt", (f) => <DateCell icon={CalendarCheck} {...f} time sx={NARROW_FULL} />)}
      {more && <DateCell icon={CalendarCheck} {...at("Last contact", "lastContactAt")} />}
      {later("currentMarketing", (f) => <TextCell icon={Megaphone} {...f} sx={FULL} />)}
      {later("mainProblem", (f) => <TextCell icon={StickyNote} {...f} multiline sx={FULL} />)}
      {later("nextAction", (f) => <TextCell icon={StickyNote} {...f} sx={FULL} />)}
      {/* a campaign goes only to those who said yes, and where is kept with it */}
      {more && <PickCell icon={MessageCircle} {...at("WhatsApp offers", "offers")} value={lead.offers?.yes ? lead.offers.how : ""} items={YES_WHERE} canClear onSave={(how) => onSave({ offers: { yes: Boolean(how), how } }, "WhatsApp offers")} />}
      {more && (
        <FormControlLabel
          sx={FULL}
          slotProps={{ typography: { sx: { fontSize: 14 } } }}
          control={<Switch checked={Boolean(lead.doNotContact)} disabled={disabled} onChange={(e) => onSave({ doNotContact: e.target.checked }, "Do not contact")} />}
          label="Do not contact (stops follow-ups)"
        />
      )}
    </Box>
  );
}
