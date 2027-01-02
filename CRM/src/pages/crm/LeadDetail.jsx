import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import ButtonBase from "@mui/material/ButtonBase";
import Chip from "@mui/material/Chip";
import DialogActions from "@mui/material/DialogActions";
import IconButton from "@mui/material/IconButton";
import MenuItem from "@mui/material/MenuItem";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import {
  ArrowLeft,
  Building2,
  CalendarCheck,
  CalendarDays,
  CircleAlert,
  Factory,
  FileText,
  Gauge,
  History as HistoryIcon,
  ListChecks,
  Megaphone,
  PhoneCall,
  Sparkles,
  Tag,
  UserCheck,
  UserRound,
  Wallet,
  Check,
  ChevronRight,
  ClipboardCopy,
  Mail,
  MessagesSquare,
  Pencil,
  Phone,
  PhoneMissed,
  PhoneOff,
  Send,
  StickyNote,
  ThumbsDown,
  ThumbsUp,
  Trash2,
  Undo2,
  MessageCircle,
} from "lucide-react";
import TextField from "../../components/TextField";
import { adminAPI, hasAccess, leadAPI } from "../../services/api";
import { useFeedback } from "../../components/Feedback";
import useMay from "../../utils/useMay";
import useDialOnPhone from "./useDialOnPhone";
import { LoadingState, WhatsAppIcon } from "../../components/common";
import { Modal } from "../../components/Modal";
import { STRIPE as INK } from "../../theme";
import { dateToApi, dueLabel, fmtDate, money } from "../../utils/format";
import LeadForm from "./LeadForm";
import LeadCalls from "./LeadCalls";
import LeadTasks from "./LeadTasks";
import { useLeadOptions } from "./useLeadOptions";
import {
  ACTIVITY_TYPES,
  BUDGET_TYPES,
  INTEREST_LEVELS,
  TEMPERATURES,
  fmtDateTime,
  handoverText,
  prettyPhone,
  YES_WHERE,
} from "./labels";
import DateField from "../../components/DateField";
import { customText } from "./LeadTable";
import LeadMarks from "./LeadMarks";
import { namesOf, worksOn } from "./people";

// Disabled buttons on the dark call desk: faint outline, not their bright colour
const DESK_DISABLED = {
  "&.Mui-disabled": { bgcolor: "transparent", color: "rgba(255,255,255,0.35)", border: "1px solid rgba(255,255,255,0.12)" },
};

// What a caller picks after a call. Each one logs an activity (and, for some,
// moves the lead) so the log reads the same whoever made the call.
// Colour pairs (text/icon, tint) used across the page
const TONE = {
  rose: { fg: "var(--rose)", bg: "var(--rose-bg)" },
  orange: { fg: "var(--orange)", bg: "var(--orange-bg)" },
  blue: { fg: "var(--blue)", bg: "var(--blue-bg)" },
  green: { fg: "var(--green)", bg: "var(--green-bg)" },
  red: { fg: "var(--red)", bg: "var(--red-bg)" },
  violet: { fg: "var(--violet)", bg: "var(--violet-bg)" },
  whatsapp: { fg: "var(--green)", bg: "var(--green-bg)" },
  slate: { fg: "var(--slate)", bg: "var(--slate-bg)" },
  honey: { fg: "var(--amber)", bg: "var(--amber-bg)" },
  sky: { fg: "var(--sky)", bg: "var(--sky-bg)" },
  teal: { fg: "var(--teal)", bg: "var(--teal-bg)" },
};

// Call outcomes come from Settings → Call outcomes: connected ones log a conversation,
// the rest a call attempt; "follow-up" asks for a call-back date, "meeting" books one.
// Known defaults keep their icons. WhatsApp and a plain note are always there.
const OUTCOME_ICONS = {
  interested: ThumbsUp,
  callback: Undo2,
  "not-interested": ThumbsDown,
  meeting: CalendarCheck,
  "no-answer": PhoneMissed,
  busy: PhoneOff,
};
const FIXED_OUTCOMES = [
  { key: "whatsapp", label: "WhatsApp sent", icon: WhatsAppIcon, tone: TONE.whatsapp, type: "message", text: "WhatsApp sent" },
  { key: "note", label: "Just a note", icon: StickyNote, tone: TONE.slate, type: "note", text: "" },
];
const buildOutcomes = (configured) => [
  ...configured
    .filter((o) => !o.archived)
    .map((o) => ({
      key: o.value,
      label: o.label,
      icon: OUTCOME_ICONS[o.value] || (o.action === "meeting" ? CalendarCheck : o.action === "follow-up" ? Undo2 : o.group === "connected" ? MessagesSquare : PhoneMissed),
      tone: { fg: `color-mix(in srgb, ${o.color} 85%, var(--mix-ink))`, bg: `${o.color}1f` },
      type: o.group === "connected" ? "conversation" : "call",
      text: o.label,
      needsFollowUp: o.action === "follow-up",
      needsMeeting: o.action === "meeting",
    })),
  ...FIXED_OUTCOMES,
];

const ACTIVITY_ICONS = {
  call: Phone,
  message: WhatsAppIcon,
  email: Mail,
  conversation: MessagesSquare,
  meeting: CalendarCheck,
  note: StickyNote,
};
const ACTIVITY_TONES = {
  call: TONE.blue,
  message: TONE.whatsapp,
  email: TONE.sky,
  conversation: TONE.teal,
  meeting: TONE.violet,
  note: TONE.slate,
};
// History entries logged from an outcome button keep that outcome's colour
const toneForActivity = (a, outcomes) =>
  outcomes.find((o) => o.text && a.note?.startsWith(o.text))?.tone || ACTIVITY_TONES[a.type] || TONE.slate;

const TEMP_TONES = {
  hot: { fg: "var(--red)", bg: "var(--red-bg)", dot: "#dc2626" },
  warm: { fg: "var(--amber)", bg: "var(--amber-bg)", dot: "#f59e0b" },
  cold: { fg: "var(--blue)", bg: "var(--blue-bg)", dot: "#3b82f6" },
  "not-qualified": { fg: "var(--slate)", bg: "var(--slate-bg)", dot: "#9ca3af" },
};

// Small coloured tag (title row, facts)
function Tag_({ tone, icon: Icon, children }) {
  return (
    <Box
      component="span"
      sx={{
        display: "inline-flex",
        alignItems: "center",
        gap: 0.75,
        px: 1.25,
        py: 0.5,
        borderRadius: 0.75,
        fontSize: 13,
        fontWeight: 500,
        color: tone.fg,
        bgcolor: tone.bg,
        whiteSpace: "nowrap",
      }}
    >
      {Icon && <Icon size={14} />}
      {children}
    </Box>
  );
}

// Card heading with a coloured icon badge
function SectionTitle({ icon, tone, title, subtitle, action }) {
  const Icon = icon;
  return (
    <Stack direction="row" spacing={1.5} sx={{ alignItems: "center", mb: subtitle ? 2 : 1.5 }}>
      <Box sx={{ width: 36, height: 36, borderRadius: 1, display: "grid", placeItems: "center", bgcolor: tone.bg, color: tone.fg, flexShrink: 0 }}>
        <Icon size={18} />
      </Box>
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography variant="h6" sx={{ lineHeight: 1.3 }}>
          {title}
        </Typography>
        {subtitle && (
          <Typography variant="body2" color="text.secondary">
            {subtitle}
          </Typography>
        )}
      </Box>
      {action}
    </Stack>
  );
}

const digits = (phone = "") => phone.replace(/\D/g, "");
// Indian numbers read best as 5 + 5 digits
const whatsappLink = (phone = "") => {
  const d = digits(phone);
  return `https://wa.me/${d.length === 10 ? `91${d}` : d}`;
};

const ago = (date) => {
  const mins = Math.round((Date.now() - new Date(date)) / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.round(hours / 24);
  return days === 1 ? "yesterday" : days < 30 ? `${days} days ago` : fmtDate(date);
};

function Fact({ label, off, icon: Icon, tone, children }) {
  if (off) return null;
  return (
    <Box sx={{ display: "grid", gridTemplateColumns: "140px 1fr", gap: 1.5, py: 1.25, alignItems: "center" }}>
      <Stack direction="row" spacing={1} sx={{ alignItems: "center", color: "text.secondary" }}>
        {Icon && <Icon size={16} color={tone?.fg} />}
        <Typography variant="body2" color="text.secondary">
          {label}
        </Typography>
      </Stack>
      <Typography variant="body2" component="div" sx={{ fontWeight: 500, wordBreak: "break-word" }}>
        {children || <Box component="span" sx={{ color: "text.disabled", fontWeight: 400 }}>Not added</Box>}
      </Typography>
    </Box>
  );
}

const emptyLog = () => ({ outcome: null, note: "", followUp: "", meetingAt: "" });

export default function LeadDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { notify, confirm } = useFeedback();
  const dial = useDialOnPhone();
  const [lead, setLead] = useState(null);
  const [me, setMe] = useState(null);
  const [owners, setOwners] = useState([]);
  const [dueQueue, setDueQueue] = useState([]);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState(false);
  const leadOptions = useLeadOptions();
  const OUTCOMES = useMemo(() => buildOutcomes(leadOptions.lists.callOutcomes), [leadOptions]);
  // the pipeline bar: new, the active stages, won (lost is shown apart)
  const PIPELINE = leadOptions.lists.stages.map((st) => st.value).filter((v) => v !== "lost");
  const at = leadOptions.stageOf; // a lead's stage as this person's list has it
  const meetingStage = leadOptions.lists.stages.find((st) => st.milestone === "meeting")?.value;
  // a fact's name, and whether the company took that field away
  const of = (key) => ({ label: leadOptions.builtin(key).label, off: !leadOptions.shows(key, key === "budget" ? lead.budget?.amount : lead[key]) });
  const [handover, setHandover] = useState(false);
  const [log, setLog] = useState(emptyLog);
  const [saving, setSaving] = useState(false);
  // a change that needs a reason first: { field: "stage", value: "lost" } or temperature not-qualified
  const [asking, setAsking] = useState(null);
  const may = useMay();
  const canUpdate = may("leads.update");

  const load = useCallback(async () => {
    try {
      const res = await leadAPI.getById(id);
      setLead(res.lead);
    } catch (err) {
      setError(err.message || "Could not load the lead");
    }
  }, [id]);

  // Follow-ups due today or overdue, oldest first: the caller's queue
  const loadQueue = useCallback(() => {
    leadAPI
      .getAll({ followUp: "due" })
      .then((res) =>
        setDueQueue(
          (res.leads || []).sort((a, b) => new Date(a.nextFollowUpAt) - new Date(b.nextFollowUpAt)),
        ),
      )
      .catch(() => {});
  }, []);

  useEffect(() => {
    setLead(null);
    setLog(emptyLog());
    load();
    loadQueue();
  }, [load, loadQueue]);

  useEffect(() => {
    adminAPI
      .getProfile()
      .then((res) => setMe(res?.admin || null))
      .catch(() => {});
    adminAPI
      .listUsers()
      // only people who can open leads can own one
      .then((list) => setOwners(list.filter((u) => hasAccess(u, "leads.read"))))
      .catch(() => {});
  }, []);

  // the calling queue stays personal for team members, though they can open any lead
  const myId = String(me?.id || me?._id || "");
  const queue = dueQueue.filter((l) => l._id !== id && (may("assign.update") || worksOn(l, myId)));
  const nextDue = queue[0];
  const othersDue = queue.length;

  const update = async (changes, done) => {
    try {
      const res = await leadAPI.update(id, changes);
      setLead(res.lead);
      if (done) notify(done, "success");
      loadQueue();
      return true;
    } catch (err) {
      notify(err.message || "Could not update the lead", "error");
      return false;
    }
  };

  const moveStage = (stage) => {
    if (stage === at(lead.stage)) return;
    if (stage === "lost") setAsking({ field: "stage", value: "lost", reason: "" });
    else update({ stage }, `Moved to ${leadOptions.stages[stage] || stage}`);
  };

  const setTemperature = (temperature) => {
    if (!temperature || temperature === lead.temperature) return;
    if (temperature === "not-qualified") setAsking({ field: "temperature", value: temperature, reason: "" });
    else update({ temperature }, `Marked ${TEMPERATURES[temperature]}`);
  };

  const confirmReason = async (e) => {
    e.preventDefault();
    const changes =
      asking.field === "stage"
        ? { stage: "lost", lostReason: asking.reason }
        : { temperature: "not-qualified", disqualifyReason: asking.reason };
    if (await update(changes, asking.field === "stage" ? leadOptions.words.done : "Marked not qualified")) setAsking(null);
  };

  const outcome = OUTCOMES.find((o) => o.key === log.outcome);

  const saveLog = async (e) => {
    e.preventDefault();
    if (!outcome) return;
    if (outcome.type === "note" && !log.note.trim()) {
      notify("Write the note first", "error");
      return;
    }
    if (outcome.needsFollowUp && !log.followUp) {
      notify("Pick when to call back", "error");
      return;
    }
    if (outcome.needsMeeting && !log.meetingAt) {
      notify("Pick the meeting date and time", "error");
      return;
    }
    setSaving(true);
    try {
      const note = [outcome.text, log.note.trim()].filter(Boolean).join(": ");
      let res = await leadAPI.addActivity(id, { type: outcome.type, note });
      // A chosen date beats the automatic schedule; a booked meeting moves the stage
      const changes = {};
      if (log.followUp) changes.nextFollowUpAt = dateToApi(log.followUp);
      if (outcome.needsMeeting) {
        changes.meetingAt = new Date(log.meetingAt).toISOString();
        if (meetingStage && PIPELINE.indexOf(at(lead.stage)) < PIPELINE.indexOf(meetingStage)) changes.stage = meetingStage;
      }
      if (Object.keys(changes).length) res = await leadAPI.update(id, changes);
      setLead(res.lead);
      setLog(emptyLog());
      notify("Call saved", "success");
      loadQueue();
    } catch (err) {
      notify(err.message || "Could not save the call", "error");
    } finally {
      setSaving(false);
    }
  };

  const removeActivity = async (a) => {
    const ok = await confirm({ title: "Remove entry", message: "Remove this entry from the history?", confirmLabel: "Remove" });
    if (!ok) return;
    try {
      const res = await leadAPI.deleteActivity(id, a._id);
      setLead(res.lead);
    } catch (err) {
      notify(err.message || "Could not remove the entry", "error");
    }
  };

  const [removing, setRemoving] = useState(false);
  const removeLead = async () => {
    const ok = await confirm({
      title: "Delete lead",
      message: `Delete ${lead.leadId} (${lead.businessName}) and its history? This cannot be undone.`,
      confirmLabel: "Delete",
    });
    if (!ok) return;
    setRemoving(true);
    try {
      await leadAPI.delete(id);
      notify("Lead deleted", "success");
      navigate("/dashboard/crm/leads", { replace: true }); // Back must not open a lead that is gone
    } catch (err) {
      notify(err.message || "Could not delete the lead", "error");
      setRemoving(false);
    }
  };

  const copyHandover = async () => {
    try {
      await navigator.clipboard.writeText(handoverText(lead, leadOptions));
      notify("Handover copied", "success");
    } catch {
      notify("Copy failed; select the text and copy it", "error");
    }
  };

  if (error) return <Alert severity="error">{error}</Alert>;
  if (!lead) return <LoadingState text="Loading lead..." />;

  const closed = lead.stage === "won" || lead.stage === "lost" || lead.temperature === "not-qualified" || lead.doNotContact;
  const due = lead.nextFollowUpAt ? dueLabel(lead.nextFollowUpAt) : "";
  const late = /overdue|today/i.test(due);
  const activities = [...(lead.activities || [])].sort((a, b) => new Date(b.at) - new Date(a.at));
  const stageIndex = PIPELINE.indexOf(at(lead.stage));
  const canRemove = (a) => canUpdate && (may("leads.delete") || String(a.by) === String(me?._id || me?.id));

  return (
    <Box>
      {/* Back, and the next follow-up in the queue */}
      <Stack direction="row" sx={{ justifyContent: "space-between", alignItems: "center", mb: 1.5, gap: 1 }}>
        <Button
          variant="text"
          color="inherit"
          startIcon={<ArrowLeft size={16} />}
          onClick={() => navigate("/dashboard/crm/leads")}
          sx={{ ml: -1.5, color: "text.secondary" }}
        >
          All leads
        </Button>
        <Tooltip title={nextDue ? `Next: ${nextDue.businessName}` : "No other follow-ups due today"}>
          <span>
            <Button
              variant="outlined"
              endIcon={<ChevronRight size={16} />}
              disabled={!nextDue}
              onClick={() => navigate(`/dashboard/crm/leads/${nextDue._id}`)}
            >
              Next due lead{othersDue ? ` (${othersDue})` : ""}
            </Button>
          </span>
        </Tooltip>
      </Stack>

      {/* Title row */}
      <Stack
        direction={{ xs: "column", md: "row" }}
        sx={{ justifyContent: "space-between", alignItems: { md: "flex-end" }, gap: 2, mb: 2.5 }}
      >
        <Box sx={{ minWidth: 0 }}>
          <Stack direction="row" sx={{ alignItems: "center", gap: 1 }}>
            <Typography variant="h4" sx={{ fontSize: { xs: 26, md: 32 } }}>
              {lead.businessName}
            </Typography>
            <LeadMarks lead={lead} size={24} />
          </Stack>
          <Stack direction="row" sx={{ mt: 1, gap: 1, flexWrap: "wrap", alignItems: "center" }}>
            <Tag_ tone={TEMP_TONES[lead.temperature] || TEMP_TONES.cold} icon={Gauge}>
              {TEMPERATURES[lead.temperature]}
            </Tag_>
            <Tag_ tone={lead.stage === "won" ? TONE.green : lead.stage === "lost" ? TONE.red : TONE.honey} icon={ListChecks}>
              {leadOptions.stages[lead.stage] || lead.stage}
            </Tag_>
            <Tag_ tone={TONE.sky} icon={Tag}>
              From {leadOptions.sources[lead.source] || lead.source || "other"}
            </Tag_>
            <Tag_ tone={TONE.violet} icon={UserRound}>
              {namesOf(lead) || "No owner yet"}
            </Tag_>
            <Typography variant="body2" color="text.disabled" sx={{ ml: 0.5 }}>
              {lead.leadId}
            </Typography>
          </Stack>
        </Box>
        <Stack direction="row" spacing={1} sx={{ flexShrink: 0 }}>
          {canUpdate && (
            <Button variant="outlined" startIcon={<Pencil size={16} />} onClick={() => setEditing(true)}>
              Edit
            </Button>
          )}
          <Button variant="outlined" startIcon={<Send size={16} />} onClick={() => setHandover(true)}>
            Handover
          </Button>
          {may("leads.delete") && (
            <Tooltip title="Delete lead">
              <span>
                <IconButton color="error" aria-label="Delete lead" onClick={removeLead} loading={removing}>
                  <Trash2 size={18} />
                </IconButton>
              </span>
            </Tooltip>
          )}
        </Stack>
      </Stack>

      {/* Call desk: who to call, one tap to reach them, and when they're due */}
      <Box
        sx={{
          bgcolor: "var(--desk)",
          color: "#fff",
          borderRadius: 1.5,
          p: { xs: 2.5, md: 3 },
          display: "grid",
          // one line on wide screens: who and the number | reach them | when they're due
          gridTemplateColumns: { xs: "1fr", md: "minmax(0, 1fr) auto auto" },
          gap: { xs: 2.5, md: 4 },
          alignItems: "center",
        }}
      >
        <Box sx={{ minWidth: 0 }}>
          <Typography sx={{ color: "rgba(255,255,255,0.65)", fontSize: 14 }}>
            {lead.contactPerson ? `Ask for ${lead.contactPerson}` : "Contact name not added"}
          </Typography>
          <Typography
            sx={{ fontSize: { xs: 30, md: 38 }, fontWeight: 500, letterSpacing: "0.01em", lineHeight: 1.2, mt: 0.25 }}
          >
            {lead.phone ? prettyPhone(lead.phone) : "No phone number"}
          </Typography>
          {lead.owner?.telecaller?.callingNumber && (
            <Typography sx={{ color: "rgba(255,255,255,0.65)", fontSize: 13, mt: 0.5 }}>
              Call from {lead.owner.username}&apos;s work number {prettyPhone(lead.owner.telecaller.callingNumber)}
            </Typography>
          )}
        </Box>

        <Stack direction="row" sx={{ gap: 1, flexWrap: "wrap", justifyContent: { md: "flex-end" } }}>
          <Button
            variant="contained"
            size="large"
            startIcon={<Phone size={18} />}
            onClick={(e) => dial(lead, e)}
            disabled={!lead.phone || lead.doNotContact}
            sx={DESK_DISABLED}
          >
            Call
          </Button>
          <Button
            size="large"
            startIcon={<WhatsAppIcon size={18} />}
            href={lead.phone ? whatsappLink(lead.phone) : undefined}
            target="_blank"
            rel="noopener noreferrer"
            disabled={!lead.phone || lead.doNotContact}
            sx={{ bgcolor: "#25d366", color: "#062e16", "&:hover": { bgcolor: "#1ebe5a" }, ...DESK_DISABLED }}
          >
            WhatsApp
          </Button>
          <Button
            size="large"
            startIcon={<Mail size={18} />}
            href={lead.email ? `mailto:${lead.email}` : undefined}
            disabled={!lead.email || lead.doNotContact}
            sx={{
              color: "#fff",
              border: "1px solid rgba(255,255,255,0.25)",
              "&:hover": { bgcolor: "rgba(255,255,255,0.08)" },
              "&.Mui-disabled": { color: "rgba(255,255,255,0.35)", borderColor: "rgba(255,255,255,0.12)" },
            }}
          >
            Email
          </Button>
        </Stack>

        <Box
          sx={{
            borderLeft: { md: "1px solid rgba(255,255,255,0.15)" },
            borderTop: { xs: "1px solid rgba(255,255,255,0.15)", md: "none" },
            pl: { md: 4 },
            pt: { xs: 2, md: 0 },
            minWidth: { md: 220 },
          }}
        >
          <Typography sx={{ color: "rgba(255,255,255,0.65)", fontSize: 14 }}>
            {lead.doNotContact ? "Follow-ups stopped" : "Next follow-up"}
          </Typography>
          {lead.doNotContact ? (
            <Typography sx={{ fontSize: 20, fontWeight: 500, mt: 0.5 }}>Do not contact</Typography>
          ) : lead.nextFollowUpAt ? (
            <>
              <Typography sx={{ fontSize: 22, fontWeight: 500, mt: 0.5 }}>
                {new Date(lead.nextFollowUpAt).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" })}
              </Typography>
              <Typography sx={{ fontSize: 14, fontWeight: 500, color: late ? "#fca5a5" : "#fcd34d" }}>{due}</Typography>
            </>
          ) : (
            <Typography sx={{ fontSize: 20, fontWeight: 500, mt: 0.5 }}>{closed ? "Closed" : "Not set"}</Typography>
          )}
          <Typography sx={{ color: "rgba(255,255,255,0.65)", fontSize: 13, mt: 1.5 }}>
            {lead.lastContactAt ? `Last contact ${ago(lead.lastContactAt)}` : "Not contacted yet"}
            {lead.contactAttempts ? `, ${lead.contactAttempts} attempt${lead.contactAttempts === 1 ? "" : "s"}` : ""}
          </Typography>
        </Box>
      </Box>

      {/* Stage track: click a step to move the lead there */}
      <Box
        role="group"
        aria-label="Lead stage"
        sx={{
          display: "flex",
          mt: 2,
          mb: 1.5,
          border: 1,
          borderColor: "divider",
          borderRadius: 1,
          bgcolor: "background.paper",
          overflowX: "auto",
        }}
      >
        {[...PIPELINE, "lost"].map((stage, i) => {
          const current = at(lead.stage) === stage;
          const passed = lead.stage !== "lost" && stageIndex > i && stage !== "lost";
          const isLost = stage === "lost";
          return (
            <ButtonBase
              key={stage}
              onClick={() => moveStage(stage)}
              disabled={!canUpdate}
              aria-pressed={current}
              sx={{
                flex: "1 0 auto",
                px: 2,
                py: 1.25,
                gap: 0.75,
                fontSize: 14,
                fontWeight: 500,
                whiteSpace: "nowrap",
                borderLeft: i ? 1 : 0,
                borderColor: "divider",
                // done steps green with a tick, the current one honey; Won green, Lost red
                color: current ? (isLost ? "error.contrastText" : stage === "won" ? "success.contrastText" : INK) : passed ? TONE.green.fg : isLost ? TONE.red.fg : "text.secondary",
                bgcolor: current
                  ? isLost
                    ? "error.main"
                    : stage === "won"
                      ? "success.main"
                      : "primary.main"
                  : passed
                    ? TONE.green.bg
                    : "transparent",
                "&:hover": { bgcolor: current ? undefined : isLost ? TONE.red.bg : stage === "won" ? TONE.green.bg : "action.hover" },
                "&.Mui-focusVisible": { outline: "2px solid", outlineColor: "primary.main", outlineOffset: -2 },
              }}
            >
              {passed && <Check size={14} />}
              {leadOptions.stages[stage]}
            </ButtonBase>
          );
        })}
      </Box>

      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", lg: "minmax(0, 3fr) minmax(0, 2fr)" }, gap: 1.5, alignItems: "start" }}>
        {/* Log the call (who may change the lead), then the history */}
        <Paper sx={{ p: { xs: 2, md: 3 } }}>
          {canUpdate && (
            <>
              <SectionTitle
                icon={PhoneCall}
                tone={TONE.honey}
                title="How did it go?"
                subtitle="Pick what happened. The next follow-up follows the call schedule unless you choose a date."
              />

              <Box component="form" onSubmit={saveLog}>
                <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr 1fr", sm: "repeat(4, 1fr)" }, gap: 1 }}>
                  {OUTCOMES.map((o) => {
                    const Icon = o.icon;
                    const selected = log.outcome === o.key;
                    return (
                      <ButtonBase
                        key={o.key}
                        onClick={() => setLog({ ...log, outcome: selected ? null : o.key })}
                        aria-pressed={selected}
                        sx={{
                          flexDirection: "column",
                          alignItems: "flex-start",
                          gap: 1,
                          p: 1.5,
                          minHeight: 92,
                          textAlign: "left",
                          border: "1px solid",
                          borderColor: selected ? o.tone.fg : "divider",
                          bgcolor: selected ? o.tone.bg : "background.paper",
                          borderRadius: 1.5,
                          fontSize: 14,
                          fontWeight: 500,
                          color: selected ? o.tone.fg : "text.primary",
                          boxShadow: selected ? `inset 0 0 0 1px ${o.tone.fg}` : "none",
                          transition: "border-color .15s, background-color .15s",
                          "&:hover": { borderColor: o.tone.fg },
                          "&.Mui-focusVisible": { outline: "2px solid", outlineColor: o.tone.fg, outlineOffset: 2 },
                        }}
                      >
                        <Box
                          sx={{
                            width: 32,
                            height: 32,
                            borderRadius: 1,
                            display: "grid",
                            placeItems: "center",
                            bgcolor: selected ? "background.paper" : o.tone.bg,
                            color: o.tone.fg,
                          }}
                        >
                          <Icon size={17} />
                        </Box>
                        {o.label}
                      </ButtonBase>
                    );
                  })}
                </Box>

                {outcome && (
                  <Stack spacing={2} sx={{ mt: 2.5 }}>
                    <TextField
                      label={outcome.type === "note" ? "Note" : "Note (optional)"}
                      placeholder={outcome.key === "not-interested" ? "Why? e.g. already has an agency" : "What did they say?"}
                      multiline
                      minRows={2}
                      value={log.note}
                      onChange={(e) => setLog({ ...log, note: e.target.value })}
                      autoFocus
                    />
                    <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
                      {outcome.needsMeeting && (
                        <DateField
                          time
                          label="Meeting"
                          required
                          value={log.meetingAt}
                          onChange={(e) => setLog({ ...log, meetingAt: e.target.value })}
                        />
                      )}
                      {outcome.type !== "note" && (
                        <DateField
                          label={outcome.needsFollowUp ? "Call back on" : "Next follow-up (optional)"}
                          required={Boolean(outcome.needsFollowUp)}
                          value={log.followUp}
                          onChange={(e) => setLog({ ...log, followUp: e.target.value })}
                          helperText={outcome.needsFollowUp ? " " : "Leave empty to use the schedule"}
                        />
                      )}
                    </Stack>
                    <Stack direction="row" spacing={1}>
                      <Button type="submit" variant="contained" size="large" disabled={saving}>
                        {saving ? "Saving..." : outcome.type === "note" ? "Save note" : "Save call"}
                      </Button>
                      <Button color="inherit" onClick={() => setLog(emptyLog())} disabled={saving}>
                        Cancel
                      </Button>
                    </Stack>
                  </Stack>
                )}
              </Box>
            </>
          )}

          <Box sx={{ mt: canUpdate ? 4 : 0 }}>
            <SectionTitle
              icon={HistoryIcon}
              tone={TONE.slate}
              title="History"
              action={
                activities.length > 0 && (
                  <Typography variant="body2" color="text.secondary">
                    {activities.length} entr{activities.length === 1 ? "y" : "ies"}
                  </Typography>
                )
              }
            />
          </Box>
          {activities.length === 0 ? (
            <Typography variant="body2" color="text.secondary">
              {canUpdate ? "No calls yet. Make the first call and pick how it went above." : "No calls yet."}
            </Typography>
          ) : (
            <Box component="ol" sx={{ listStyle: "none", m: 0, p: 0 }}>
              {activities.map((a, i) => {
                const Icon = ACTIVITY_ICONS[a.type] || StickyNote;
                const tone = toneForActivity(a, OUTCOMES);
                return (
                  <Box component="li" key={a._id} sx={{ display: "grid", gridTemplateColumns: "32px 1fr auto", gap: 1.5 }}>
                    {/* icon on a line joining the entries */}
                    <Box sx={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
                      <Box
                        sx={{
                          width: 32,
                          height: 32,
                          borderRadius: "50%",
                          display: "grid",
                          placeItems: "center",
                          bgcolor: tone.bg,
                          color: tone.fg,
                        }}
                      >
                        <Icon size={16} />
                      </Box>
                      {i < activities.length - 1 && <Box sx={{ flex: 1, width: "1px", bgcolor: "divider", my: 0.5 }} />}
                    </Box>
                    <Box sx={{ pb: 2.5, minWidth: 0 }}>
                      <Typography variant="body2" sx={{ fontWeight: 500, whiteSpace: "pre-wrap" }}>
                        {a.note || ACTIVITY_TYPES[a.type]}
                      </Typography>
                      <Tooltip title={fmtDateTime(a.at)} placement="bottom-start">
                        <Typography variant="caption" color="text.secondary">
                          {ACTIVITY_TYPES[a.type].replace(/ \(.*\)$/, "")}, {ago(a.at)}
                          {a.byName ? ` by ${a.byName}` : ""}
                        </Typography>
                      </Tooltip>
                    </Box>
                    {canRemove(a) ? (
                      <IconButton size="small" aria-label="Remove entry" onClick={() => removeActivity(a)}>
                        <Trash2 size={15} />
                      </IconButton>
                    ) : (
                      <span />
                    )}
                  </Box>
                );
              })}
            </Box>
          )}
        </Paper>

        {/* What we know about them */}
        <Stack spacing={1.5}>
          <Paper sx={{ p: { xs: 2, md: 3 } }}>
            <SectionTitle icon={Building2} tone={TONE.blue} title="Lead" />
            <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
              How warm are they?
            </Typography>
            <ToggleButtonGroup
              exclusive
              size="small"
              value={lead.temperature}
              onChange={(_, v) => setTemperature(v)}
              disabled={!canUpdate}
              aria-label="Lead temperature"
              sx={{ mb: 2, display: "grid", gridTemplateColumns: "repeat(4, 1fr)", alignSelf: "stretch", width: "100%" }}
            >
              {Object.entries(TEMPERATURES).map(([v, l]) => (
                <ToggleButton
                  key={v}
                  value={v}
                  sx={{
                    fontWeight: 500,
                    textTransform: "none",
                    gap: 0.75,
                    "&.Mui-selected, &.Mui-selected:hover": { color: TEMP_TONES[v].fg, bgcolor: TEMP_TONES[v].bg },
                  }}
                >
                  <Box component="span" sx={{ width: 8, height: 8, borderRadius: "50%", bgcolor: TEMP_TONES[v].dot, flexShrink: 0 }} />
                  {l}
                </ToggleButton>
              ))}
            </ToggleButtonGroup>
            {lead.temperature === "not-qualified" && (
              <Alert severity="info" sx={{ mb: 1.5 }}>
                Not qualified: {lead.disqualifyReason}
              </Alert>
            )}
            {lead.stage === "lost" && (
              <Alert severity="error" sx={{ mb: 1.5 }}>
                {leadOptions.stages.lost}: {leadOptions.lostReasons[lead.lostReason] || lead.lostReason}
              </Alert>
            )}
            <Box sx={{ "& > div + div": { borderTop: 1, borderColor: "divider" } }}>
              <Fact {...of("industry")} icon={Factory} tone={TONE.blue}>{lead.industry}</Fact>
              <Fact {...of("services")} icon={Sparkles} tone={TONE.blue}>
                {(lead.services || []).length > 0 && (
                  <Stack direction="row" sx={{ gap: 0.5, flexWrap: "wrap" }}>
                    {lead.services.map((s) => (
                      <Chip key={s} size="small" label={leadOptions.products[s] || s} />
                    ))}
                  </Stack>
                )}
              </Fact>
              <Fact {...of("budget")} icon={Wallet} tone={TONE.blue}>
                {lead.budget?.amount != null
                  ? `${money(lead.budget.amount)} (${(BUDGET_TYPES[lead.budget.type] || "").toLowerCase()})`
                  : lead.budget?.type && lead.budget.type !== "unknown"
                    ? BUDGET_TYPES[lead.budget.type]
                    : null}
              </Fact>
              <Fact {...of("proposalValue")} icon={FileText} tone={TONE.blue}>{lead.proposalValue != null && money(lead.proposalValue)}</Fact>
              <Fact {...of("meetingAt")} icon={CalendarDays} tone={TONE.blue}>{lead.meetingAt && fmtDateTime(lead.meetingAt)}</Fact>
              <Fact {...of("nextAction")} icon={ListChecks} tone={TONE.blue}>{lead.nextAction}</Fact>
              <Fact {...of("email")} icon={Mail} tone={TONE.blue}>{lead.email}</Fact>
              <Fact label="WhatsApp offers" icon={MessageCircle} tone={TONE.blue}>{lead.offers?.yes && (YES_WHERE[lead.offers.how] || lead.offers.how)}</Fact>
              {leadOptions.lists.fields
                .filter((f) => !f.archived || customText(f, lead.custom?.[f.value]))
                .map((f) => (
                  <Fact key={f.value} label={f.label} icon={ListChecks} tone={TONE.blue}>
                    {customText(f, lead.custom?.[f.value])}
                  </Fact>
                ))}
            </Box>
          </Paper>

          <Paper sx={{ p: { xs: 2, md: 3 } }}>
            <SectionTitle
              icon={Send}
              tone={TONE.violet}
              title="Sales details"
              action={
                canUpdate && (
                  <Button size="small" variant="text" startIcon={<Pencil size={14} />} onClick={() => setEditing(true)}>
                    Fill in
                  </Button>
                )
              }
            />
            <Box sx={{ "& > div + div": { borderTop: 1, borderColor: "divider" } }}>
              <Fact {...of("decisionMaker")} icon={UserCheck} tone={TONE.violet}>{lead.decisionMaker}</Fact>
              <Fact {...of("interest")} icon={Gauge} tone={TONE.violet}>{INTEREST_LEVELS[lead.interest]}</Fact>
              <Fact {...of("currentMarketing")} icon={Megaphone} tone={TONE.violet}>{lead.currentMarketing}</Fact>
              <Fact {...of("mainProblem")} icon={CircleAlert} tone={TONE.violet}>{lead.mainProblem}</Fact>
            </Box>
          </Paper>

          {may("assign.update") && (
            <LeadTasks key={`tasks-${id}`} leadId={id} ownerId={lead.owner?._id} owners={owners} />
          )}

          <LeadCalls key={id} leadId={id} />
        </Stack>
      </Box>

      {editing && (
        <LeadForm
          lead={lead}
          owners={owners}
          canAssign={may("assign.update")}
          onClose={() => setEditing(false)}
          onSaved={() => {
            notify("Lead updated", "success");
            setEditing(false);
            load();
            loadQueue();
          }}
        />
      )}

      {asking && (
        <Modal
          title={asking.field === "stage" ? leadOptions.words.why : "Why isn't this lead qualified?"}
          onClose={() => setAsking(null)}
        >
          <Box component="form" onSubmit={confirmReason} sx={{ pt: 1, minWidth: { sm: 400 } }}>
            {asking.field === "stage" ? (
              <TextField
                select
                label="Reason"
                required
                value={asking.reason}
                onChange={(e) => setAsking({ ...asking, reason: e.target.value })}
              >
                {Object.entries(leadOptions.lostReasons).map(([v, l]) => (
                  <MenuItem key={v} value={v}>
                    {l}
                  </MenuItem>
                ))}
              </TextField>
            ) : (
              <TextField
                label="Reason"
                required
                autoFocus
                placeholder="e.g. no budget, not the decision maker"
                value={asking.reason}
                onChange={(e) => setAsking({ ...asking, reason: e.target.value })}
              />
            )}
            <DialogActions sx={{ px: 0, pt: 3, pb: 0 }}>
              <Button color="inherit" onClick={() => setAsking(null)}>
                Cancel
              </Button>
              <Button type="submit" variant="contained" disabled={!asking.reason.trim()}>
                {asking.field === "stage" ? leadOptions.words.lose : "Mark not qualified"}
              </Button>
            </DialogActions>
          </Box>
        </Modal>
      )}

      {handover && (
        <Modal title="Handover" onClose={() => setHandover(false)}>
          <Box
            component="pre"
            sx={{ m: 0, p: 2, bgcolor: "action.hover", borderRadius: 1.5, whiteSpace: "pre-wrap", fontFamily: "inherit", fontSize: 14 }}
          >
            {handoverText(lead, leadOptions)}
          </Box>
          <Stack direction="row" sx={{ justifyContent: "flex-end", pt: 2 }}>
            <Button variant="contained" startIcon={<ClipboardCopy size={16} />} onClick={copyHandover}>
              Copy
            </Button>
          </Stack>
        </Modal>
      )}
    </Box>
  );
}
