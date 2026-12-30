import { useCallback, useEffect, useState } from "react";
import Alert from "@mui/material/Alert";
import Avatar from "@mui/material/Avatar";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import ButtonBase from "@mui/material/ButtonBase";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import Drawer from "@mui/material/Drawer";
import IconButton from "@mui/material/IconButton";
import MenuItem from "@mui/material/MenuItem";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import {
  CalendarCheck,
  CalendarClock,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Mail,
  MessagesSquare,
  Pencil,
  Phone,
  PhoneOff,
  Play,
  StickyNote,
  Tag,
  Thermometer,
  Trash2,
  User,
  Briefcase,
  X,
} from "lucide-react";
import { leadAPI, mobileAPI } from "../../services/api";
import { useKeepFresh } from "../../services/useKeepFresh";
import { useSlideOut } from "../../services/useSlideOut";
import { useFeedback } from "../../components/Feedback";
import useMay from "../../utils/useMay";
import useDialOnPhone from "./useDialOnPhone";
import { LoadingState, WhatsAppIcon } from "../../components/common";
import { dueLabel, fmtDate, money } from "../../utils/format";
import { ACTIVITY_TYPES, BUDGET_TYPES, INTEREST_LEVELS, TEMPERATURES, fmtDateTime } from "./labels";
import FollowUpPicker from "./FollowUpPicker";
import LeadCalls from "./LeadCalls";
import LeadForm from "./LeadForm";
import StageFlow from "./StageFlow";
import { customText } from "./LeadTable";
import { useLeadOptions } from "./useLeadOptions";
import LeadMarks from "./LeadMarks";
import { byKind } from "./people";

const digits = (phone = "") => phone.replace(/\D/g, "");
const whatsappLink = (phone = "") => {
  const d = digits(phone);
  return `https://wa.me/${d.length === 10 ? `91${d}` : d}`;
};
const ago = (date) => {
  const mins = Math.round((Date.now() - new Date(date)) / 60000);
  if (mins < 60) return mins < 1 ? "just now" : `${mins}m ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  return days < 7 ? `${days}d ago` : days < 60 ? `${Math.round(days / 7)}w ago` : fmtDate(date);
};
const time = (d) => new Date(d).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });
const isToday = (d) => new Date(d).toDateString() === new Date().toDateString();

const ACTIVITY_ICONS = { call: Phone, message: WhatsAppIcon, email: Mail, conversation: MessagesSquare, meeting: CalendarCheck, note: StickyNote };
// Activity filter chips; "All" shows everything
const KINDS = [
  ["all", "All", null],
  ["calls", "Calls", ["call", "conversation"]],
  ["notes", "Notes", ["note"]],
  ["whatsapp", "WhatsApp", ["message"]],
  ["meetings", "Meetings", ["meeting"]],
  ["email", "Email", ["email"]],
];

const LABEL = { fontSize: 12, fontWeight: 600, color: "text.secondary" };

function Field({ icon, label, children }) {
  const Icon = icon;
  return (
    <Box sx={{ minWidth: 0 }}>
      <Stack direction="row" spacing={0.75} sx={{ alignItems: "center", mb: 0.5 }}>
        <Icon size={14} color="#6b7280" />
        <Typography sx={LABEL}>{label}</Typography>
      </Stack>
      <Typography component="div" sx={{ fontSize: 15, wordBreak: "break-word" }}>
        {children || <Box component="span" sx={{ color: "text.disabled" }}>—</Box>}
      </Typography>
    </Box>
  );
}

// Pill-shaped select (stage, owner) in the panel header
const pillSelect = (tone) => ({
  "& .MuiOutlinedInput-root": { bgcolor: tone?.bg, color: tone?.fg, fontWeight: 600, fontSize: 14 },
  "& .MuiOutlinedInput-notchedOutline": { borderColor: tone ? "transparent" : "divider" },
  "& .MuiSelect-select": { py: 0.75, pl: 1.5 },
});

// Side panel for one lead: opens over the list, Prev/Next walks the list. The full
// page (call desk, editing every field, handover) stays one click away.
// `showCalls`: opened from a phone's calls, so its call timeline comes first.
export default function LeadPanel({ id, ids, onOpen, onClose, onChanged, onDeleted, owners, me, showCalls }) {
  const { open, close, slide } = useSlideOut(onClose);
  const { notify, confirm } = useFeedback();
  const dial = useDialOnPhone();
  const options = useLeadOptions();
  const may = useMay();
  const canUpdate = may("leads.update");
  const [lead, setLead] = useState(null);
  const [error, setError] = useState("");
  const [kind, setKind] = useState("all");
  const [more, setMore] = useState(false);
  const [note, setNote] = useState(null); // null: closed; string: draft
  const [followUp, setFollowUp] = useState(null); // anchor of the follow-up picker
  const [lost, setLost] = useState(null); // lost reason being picked
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState(false);

  const load = useCallback(async () => {
    setError("");
    try {
      const res = await leadAPI.getById(id);
      setLead(res.lead);
    } catch (err) {
      setError(err.message || "Could not load the lead");
    }
  }, [id]);

  useEffect(() => {
    setLead(null);
    setNote(null);
    setFollowUp(null);
    setMore(false);
    load();
  }, [load]);

  // A call made from the phone shows here by itself. A slower answer never undoes a newer change.
  useKeepFresh(async () => {
    if (busy || editing || !lead) return;
    const res = await leadAPI.getById(id).catch(() => null);
    if (res) setLead((cur) => (cur?._id === res.lead._id && new Date(res.lead.updatedAt) > new Date(cur.updatedAt) ? res.lead : cur));
  }, 30000);

  const at = ids.indexOf(id);
  const prev = at > 0 ? ids[at - 1] : null;
  const next = at >= 0 && at < ids.length - 1 ? ids[at + 1] : null;

  // Arrow keys walk the list, like the Prev/Next buttons (not while typing)
  useEffect(() => {
    const onKey = (e) => {
      if (editing || /INPUT|TEXTAREA/.test(e.target.tagName) || e.target.isContentEditable) return;
      if (e.key === "ArrowLeft" && prev) onOpen(prev);
      if (e.key === "ArrowRight" && next) onOpen(next);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [prev, next, onOpen, editing]);

  const keep = (res) => {
    setLead((cur) => ({ ...res.lead, owner: res.lead.owner?.username ? res.lead.owner : cur?.owner }));
    onChanged?.();
  };
  const update = async (changes, done) => {
    setBusy(true);
    try {
      const res = await leadAPI.update(id, changes);
      keep(res);
      if (done) notify(done, "success");
      return true;
    } catch (err) {
      notify(err.message || "Could not update the lead", "error");
      return false;
    } finally {
      setBusy(false);
    }
  };

  const setStage = (stage) => {
    if (stage === lead.stage) return;
    if (stage === "lost") setLost("");
    else update({ stage }, `Moved to ${options.stages[stage] || stage}`);
  };
  const setOwner = (owner) => {
    if (owner === String(lead.owner?._id || lead.owner)) return;
    const name = owners.find((o) => o._id === owner)?.username;
    update({ owner }, `Assigned to ${name}`).then((ok) => ok && setLead((cur) => ({ ...cur, owner: { _id: owner, username: name } })));
  };

  const saveNote = async (e) => {
    e.preventDefault();
    if (!note.trim()) return;
    setBusy(true);
    try {
      keep(await leadAPI.addActivity(id, { type: "note", note: note.trim() }));
      setNote(null);
      notify("Note saved", "success");
    } catch (err) {
      notify(err.message || "Could not save the note", "error");
    } finally {
      setBusy(false);
    }
  };

  // picked time, and the optional note logged with it
  const saveFollowUp = async (when, text) => {
    if (!(await update({ nextFollowUpAt: when.toISOString() }, `Follow-up set for ${fmtDateTime(when)}`))) return;
    setFollowUp(null);
    if (text) {
      try {
        keep(await leadAPI.addActivity(id, { type: "note", note: `Follow-up: ${text}` }));
      } catch (err) {
        notify(err.message || "Could not save the note", "error");
      }
    }
  };

  const remove = async () => {
    const ok = await confirm({
      title: "Delete lead",
      message: `Delete ${lead.leadId} (${lead.businessName}) and its history? This cannot be undone.`,
      confirmLabel: "Delete",
    });
    if (!ok) return;
    try {
      await leadAPI.delete(id);
      notify("Lead deleted", "success");
      onDeleted?.(id);
    } catch (err) {
      notify(err.message || "Could not delete the lead", "error");
    }
  };

  const activities = lead ? [...(lead.activities || [])].sort((a, b) => new Date(b.at) - new Date(a.at)) : [];
  const types = KINDS.find(([k]) => k === kind)[2];
  const shown = types ? activities.filter((a) => types.includes(a.type)) : activities;
  const groups = [
    ["Today", shown.filter((a) => isToday(a.at))],
    ["Earlier", shown.filter((a) => !isToday(a.at))],
  ].filter(([, list]) => list.length);
  // a call from before it was a lead isn't in its activity
  const neverCalled = lead && !showCalls && !activities.some((a) => a.type === "call" || a.type === "conversation");
  const due = lead?.nextFollowUpAt ? dueLabel(lead.nextFollowUpAt) : "";
  const late = /overdue/i.test(due);
  const canReach = lead?.phone && !lead.doNotContact;
  const ownerId = String(lead?.owner?._id || lead?.owner || "");

  return (
    <Drawer
      anchor="right"
      open={open}
      onClose={close}
      slotProps={{ transition: slide, paper: { sx: { width: { xs: "100%", sm: 640, lg: 760 }, display: "flex", flexDirection: "column" } } }}
    >
      {/* Top bar */}
      <Stack direction="row" spacing={1} sx={{ alignItems: "center", px: 1.5, py: 1, borderBottom: 1, borderColor: "divider", flexShrink: 0 }}>
        <IconButton onClick={close} aria-label="Close lead panel">
          <X size={18} />
        </IconButton>
        <Stack direction="row" sx={{ border: 1, borderColor: "divider", borderRadius: 1 }}>
          <Button size="small" color="inherit" startIcon={<ChevronLeft size={16} />} disabled={!prev} onClick={() => onOpen(prev)}>
            Prev
          </Button>
          <Button size="small" color="inherit" endIcon={<ChevronRight size={16} />} disabled={!next} onClick={() => onOpen(next)}>
            Next
          </Button>
        </Stack>
        {at >= 0 && (
          <Typography variant="body2" color="text.secondary" sx={{ display: { xs: "none", sm: "block" } }}>
            {at + 1} of {ids.length}
          </Typography>
        )}
        <Box sx={{ flex: 1 }} />
        {canUpdate && lead && (
          <Button size="small" variant="outlined" startIcon={<Pencil size={15} />} onClick={() => setEditing(true)}>
            Edit
          </Button>
        )}
        {may("leads.delete") && lead && (
          <Tooltip title="Delete lead">
            <IconButton onClick={remove} aria-label="Delete lead" color="error">
              <Trash2 size={17} />
            </IconButton>
          </Tooltip>
        )}
      </Stack>

      {error ? (
        <Alert severity="error" sx={{ m: 2 }}>
          {error}
        </Alert>
      ) : !lead ? (
        <LoadingState text="Loading lead..." />
      ) : (
        <>
          {/* Who, where in the pipeline, who owns it */}
          <Box sx={{ px: 3, pt: 2.5, pb: 2, borderBottom: 1, borderColor: "divider", flexShrink: 0 }}>
            <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5} sx={{ alignItems: { sm: "center" }, justifyContent: "space-between" }}>
              <Box sx={{ minWidth: 0 }}>
                <Stack direction="row" sx={{ alignItems: "center", gap: 1 }}>
                  <Typography variant="h5" component="h2" sx={{ fontWeight: 700 }} noWrap title={lead.businessName}>
                    {lead.businessName}
                  </Typography>
                  <LeadMarks lead={lead} size={20} />
                </Stack>
                <Typography variant="body2" color="text.secondary">
                  {lead.leadId}
                </Typography>
              </Box>
              <Stack direction="row" spacing={1} sx={{ flexShrink: 0 }}>
                {may("assign.update") ? (
                  <TextField
                    select
                    size="small"
                    value={owners.some((o) => o._id === ownerId) ? ownerId : ""}
                    disabled={busy}
                    onChange={(e) => setOwner(e.target.value)}
                    slotProps={{
                      htmlInput: { "aria-label": "Lead owner" },
                      select: {
                        displayEmpty: true,
                        IconComponent: (p) => <ChevronDown size={16} {...p} />,
                        renderValue: () => (
                          <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
                            <Avatar sx={{ width: 22, height: 22, fontSize: 11, bgcolor: "primary.main" }}>
                              {(lead.owner?.username || "?")[0].toUpperCase()}
                            </Avatar>
                            <span>{lead.owner?.username || "Unassigned"}</span>
                          </Stack>
                        ),
                      },
                    }}
                    sx={{ ...pillSelect(), minWidth: 160 }}
                  >
                    {byKind(owners, (o) => (
                      <MenuItem key={o._id} value={o._id}>
                        {o.username}
                      </MenuItem>
                    ))}
                  </TextField>
                ) : (
                  <Stack direction="row" spacing={1} sx={{ alignItems: "center", px: 1.5, border: 1, borderColor: "divider", borderRadius: 1 }}>
                    <Avatar sx={{ width: 22, height: 22, fontSize: 11, bgcolor: "primary.main" }}>
                      {(lead.owner?.username || me?.username || "?")[0].toUpperCase()}
                    </Avatar>
                    <Typography variant="body2">{lead.owner?.username || me?.username}</Typography>
                  </Stack>
                )}
              </Stack>
            </Stack>

            {/* Where the lead is in the pipeline; a chevron moves it there */}
            <Stack direction="row" spacing={1} sx={{ mt: 1.75, alignItems: "center" }}>
              <Box sx={{ flex: 1, minWidth: 0, overflowX: "auto" }}>
                <StageFlow current={lead.stage} onPick={setStage} disabled={busy || !canUpdate} height={32} fontSize={12.5} />
              </Box>
              {/* Lost isn't a step in the strip: it asks for the reason */}
              {canUpdate && lead.stage !== "lost" && (
                <Button size="small" color="error" variant="outlined" disabled={busy} onClick={() => setStage("lost")} sx={{ flex: "none", whiteSpace: "nowrap" }}>
                  Mark lost
                </Button>
              )}
            </Stack>

            <Stack direction="row" spacing={1} useFlexGap sx={{ mt: 1.5, alignItems: "center", flexWrap: "wrap" }}>
              <ButtonBase
                disabled={!canUpdate}
                onClick={(e) => setFollowUp(e.currentTarget)}
                sx={{
                  gap: 0.75,
                  px: 1.25,
                  py: 0.5,
                  borderRadius: 0.75, // in a row with badges
                  fontSize: 13,
                  fontWeight: 600,
                  border: 1,
                  borderStyle: lead.nextFollowUpAt ? "solid" : "dashed",
                  borderColor: "divider",
                  color: "text.primary",
                }}
              >
                <CalendarClock size={14} />
                {lead.nextFollowUpAt ? `Follow-up ${fmtDate(lead.nextFollowUpAt)}` : "Follow-up"}
              </ButtonBase>
              {/* How late it is, on its own so the date stays readable */}
              {late && (
                <Box component="span" sx={{ px: 1.25, py: 0.5, borderRadius: 0.75, fontSize: 13, fontWeight: 600, color: "error.main", bgcolor: "#fef2f2", border: 1, borderColor: "error.light" }}>
                  {due}
                </Box>
              )}
              {neverCalled && (
                <Box component="span" sx={{ display: "inline-flex", gap: 0.75, alignItems: "center", px: 1.25, py: 0.5, borderRadius: 0.75, fontSize: 13, fontWeight: 600, color: "#b45309", bgcolor: "#fef3c7", border: 1, borderColor: "#fcd34d" }}>
                  <PhoneOff size={14} />
                  Never called
                </Box>
              )}
              {lead.doNotContact && (
                <Box component="span" sx={{ px: 1.25, py: 0.5, borderRadius: 0.75, fontSize: 13, fontWeight: 600, color: "error.main", bgcolor: "#fee2e2" }}>
                  Do not contact
                </Box>
              )}
              <Stack direction="row" spacing={0.5} sx={{ alignItems: "center", color: "text.secondary" }}>
                <Clock size={14} />
                <Typography variant="body2" color="text.secondary">
                  Added {ago(lead.createdAt)}
                </Typography>
              </Stack>
            </Stack>
          </Box>

          {/* Scrolling body: details, then the history */}
          <Box key={lead._id} className="rise" sx={{ flex: 1, overflowY: "auto", px: 3, py: 2.5, bgcolor: "#fafafa" }}>
            {showCalls && (
              <Box sx={{ mb: 2.5, "&:empty": { display: "none" } }}>
                <LeadCalls leadId={lead._id} />
              </Box>
            )}
            <Stack direction="row" spacing={1} sx={{ alignItems: "center", mb: 1.25 }}>
              <Box sx={{ width: 6, height: 6, borderRadius: "50%", bgcolor: "primary.main" }} />
              <Typography sx={LABEL}>Lead details</Typography>
            </Stack>
            <Box sx={{ p: 2.5, bgcolor: "background.paper", border: 1, borderColor: "divider", borderRadius: 1.5 }}>
              <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "repeat(3, minmax(0, 1fr))" }, gap: 2.5 }}>
                <Field icon={Phone} label="Phone">
                  {lead.phone}
                </Field>
                <Field icon={User} label="Contact person">
                  {lead.contactPerson}
                </Field>
                <Field icon={Mail} label="Email">
                  {lead.email}
                </Field>
                <Field icon={Briefcase} label="Industry">
                  {options.industries[lead.industry] || lead.industry}
                </Field>
                <Field icon={Tag} label="Lead source">
                  {options.sources[lead.source] || lead.source}
                </Field>
                <Field icon={Thermometer} label="Temperature">
                  {TEMPERATURES[lead.temperature]}
                </Field>
                {/* the admin's own lead fields */}
                {options.lists.fields
                  .filter((f) => !f.archived || customText(f, lead.custom?.[f.value]))
                  .map((f) => (
                    <Field key={f.value} icon={Tag} label={f.label}>
                      {customText(f, lead.custom?.[f.value])}
                    </Field>
                  ))}
                {more && (
                  <>
                    <Field icon={Tag} label="Services">
                      {(lead.services || []).map((s) => options.products[s] || s).join(", ")}
                    </Field>
                    <Field icon={Tag} label="Budget">
                      {lead.budget?.amount ? `${money(lead.budget.amount)} (${BUDGET_TYPES[lead.budget.type]?.toLowerCase()})` : ""}
                    </Field>
                    <Field icon={Tag} label="Proposal value">
                      {lead.proposalValue ? money(lead.proposalValue) : ""}
                    </Field>
                    <Field icon={User} label="Decision maker">
                      {lead.decisionMaker}
                    </Field>
                    <Field icon={Tag} label="Interest">
                      {INTEREST_LEVELS[lead.interest]}
                    </Field>
                    <Field icon={CalendarCheck} label="Meeting">
                      {lead.meetingAt ? fmtDateTime(lead.meetingAt) : ""}
                    </Field>
                    <Box sx={{ gridColumn: "1 / -1" }}>
                      <Field icon={StickyNote} label="Main problem">
                        {lead.mainProblem}
                      </Field>
                    </Box>
                    <Box sx={{ gridColumn: "1 / -1" }}>
                      <Field icon={StickyNote} label="Next action">
                        {lead.nextAction}
                      </Field>
                    </Box>
                  </>
                )}
              </Box>
            </Box>
            <Box sx={{ textAlign: "center", mt: -1.75, mb: 2 }}>
              <Button
                size="small"
                color="inherit"
                endIcon={<ChevronDown size={15} style={{ transform: more ? "rotate(180deg)" : "none" }} />}
                onClick={() => setMore((m) => !m)}
                sx={{ bgcolor: "background.paper", border: 1, borderColor: "divider", px: 2 }}
              >
                {more ? "Show less" : "Show more"}
              </Button>
            </Box>

            {/* History */}
            <Typography sx={{ ...LABEL, mb: 1.25 }}>Activity</Typography>
            <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: "wrap", mb: 1.5 }}>
              {KINDS.map(([k, label]) => (
                <ButtonBase
                  key={k}
                  onClick={() => setKind(k)}
                  aria-pressed={kind === k}
                  sx={{
                    px: 1.5,
                    py: 0.5,
                    borderRadius: 1,
                    fontSize: 13,
                    border: 1,
                    borderColor: kind === k ? "primary.main" : "divider",
                    bgcolor: kind === k ? "primary.main" : "background.paper",
                    color: kind === k ? "primary.contrastText" : "text.primary",
                    fontWeight: kind === k ? 600 : 400,
                  }}
                >
                  {label}
                </ButtonBase>
              ))}
            </Stack>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
              {shown.length} event{shown.length === 1 ? "" : "s"}
            </Typography>
            {groups.map(([title, list]) => (
              <Box key={title} sx={{ mb: 2 }}>
                <Stack direction="row" spacing={1} sx={{ alignItems: "center", my: 1.5 }}>
                  <Typography sx={{ ...LABEL, fontSize: 11 }}>
                    {title} · {list.length}
                  </Typography>
                  <Box sx={{ flex: 1, borderTop: 1, borderColor: "divider" }} />
                </Stack>
                <Stack spacing={1.5}>
                  {list.map((a) => {
                    const Icon = ACTIVITY_ICONS[a.type] || StickyNote;
                    return (
                      <Stack key={a._id || a.at} direction="row" spacing={1.5}>
                        <Box sx={{ width: 32, height: 32, flexShrink: 0, borderRadius: "50%", display: "grid", placeItems: "center", bgcolor: "#e0e7ff", color: "#4338ca" }}>
                          <Icon size={15} />
                        </Box>
                        <Box sx={{ minWidth: 0, flex: 1 }}>
                          <Stack direction="row" spacing={1} sx={{ justifyContent: "space-between" }}>
                            <Typography sx={{ fontWeight: 600, fontSize: 15 }}>{ACTIVITY_TYPES[a.type] || a.type}</Typography>
                            <Typography variant="caption" color="text.secondary" sx={{ whiteSpace: "nowrap" }}>
                              {a.byName ? `${a.byName} · ` : ""}
                              {isToday(a.at) ? time(a.at) : fmtDateTime(a.at)}
                            </Typography>
                          </Stack>
                          {a.note && (
                            <Typography variant="body2" color="text.secondary" sx={{ whiteSpace: "pre-wrap", wordBreak: "break-word" }}>
                              {a.note}
                            </Typography>
                          )}
                          {a.callRecord?.recording && <CallRecording recordingId={a.callRecord.recording} />}
                        </Box>
                      </Stack>
                    );
                  })}
                </Stack>
              </Box>
            ))}
            {!shown.length && (
              <Typography variant="body2" color="text.secondary" sx={{ textAlign: "center", py: 3 }}>
                Nothing logged yet.
              </Typography>
            )}
          </Box>

          {/* Note composer, above the action bar */}
          {note !== null && (
            <Box component="form" onSubmit={saveNote} sx={{ p: 2, borderTop: 1, borderColor: "divider", flexShrink: 0 }}>
              <TextField
                autoFocus
                multiline
                minRows={2}
                fullWidth
                placeholder="Write a note"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                slotProps={{ htmlInput: { "aria-label": "Note", maxLength: 2000 } }}
              />
              <Stack direction="row" spacing={1} sx={{ justifyContent: "flex-end", mt: 1 }}>
                <Button onClick={() => setNote(null)}>Cancel</Button>
                <Button type="submit" variant="contained" disabled={busy || !note.trim()}>
                  Save note
                </Button>
              </Stack>
            </Box>
          )}

          {/* One-tap actions */}
          <Box sx={{ display: "grid", gridTemplateColumns: { xs: "repeat(2, 1fr)", sm: `repeat(${canUpdate ? 4 : 2}, 1fr)` }, gap: { xs: 1, sm: 1.5 }, p: 2, borderTop: 1, borderColor: "divider", flexShrink: 0 }}>
            <Button variant="outlined" startIcon={<Phone size={17} />} onClick={(e) => dial(lead, e)} disabled={!canReach}>
              Call
            </Button>
            <Button
              variant="outlined"
              color="success"
              startIcon={<WhatsAppIcon size={17} />}
              href={canReach ? whatsappLink(lead.phone) : undefined}
              target="_blank"
              rel="noopener noreferrer"
              disabled={!canReach}
            >
              WhatsApp
            </Button>
            {canUpdate && (
              <>
                <Button variant="outlined" startIcon={<StickyNote size={17} />} onClick={() => setNote((n) => (n === null ? "" : n))}>
                  Note
                </Button>
                <Button variant="outlined" startIcon={<CalendarClock size={17} />} onClick={(e) => setFollowUp(e.currentTarget)}>
                  Follow-up
                </Button>
              </>
            )}
          </Box>
        </>
      )}

      <FollowUpPicker
        key={followUp ? "open" : "closed"}
        anchorEl={followUp}
        busy={busy}
        onClose={() => setFollowUp(null)}
        onSave={saveFollowUp}
      />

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
            onChanged?.();
          }}
        />
      )}

      {/* Lost needs a reason */}
      <Dialog open={lost !== null} onClose={() => setLost(null)} maxWidth="xs" fullWidth>
        <DialogTitle>Why was this deal lost?</DialogTitle>
        <DialogContent sx={{ pt: "8px !important" }}>
          <TextField select fullWidth label="Lost reason" value={lost || ""} onChange={(e) => setLost(e.target.value)}>
            {Object.entries(options.lostReasons).map(([v, l]) => (
              <MenuItem key={v} value={v}>
                {l}
              </MenuItem>
            ))}
          </TextField>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setLost(null)}>Cancel</Button>
          <Button
            variant="contained"
            color="error"
            disabled={busy || !lost}
            onClick={async () => (await update({ stage: "lost", lostReason: lost }, "Marked as lost")) && setLost(null)}
          >
            Mark lost
          </Button>
        </DialogActions>
      </Dialog>
    </Drawer>
  );
}

// A synced call's recording in the timeline: Play fetches a short-lived link to
// the file in cloud storage and plays it in place.
function CallRecording({ recordingId }) {
  const [src, setSrc] = useState(""); // url | "loading" | "error"
  const play = async () => {
    setSrc("loading");
    try {
      setSrc((await mobileAPI.recordingUrl(recordingId)).url);
    } catch {
      setSrc("error");
    }
  };
  if (src.startsWith("http")) {
    return <Box component="audio" controls autoPlay src={src} sx={{ width: "100%", height: 36, mt: 0.75, display: "block" }} />;
  }
  return (
    <Button size="small" startIcon={<Play size={14} />} onClick={play} disabled={src === "loading"} sx={{ mt: 0.5, ml: -0.75 }}>
      {src === "loading" ? "Loading…" : src === "error" ? "Retry recording" : "Play recording"}
    </Button>
  );
}
