import { useMemo, useState } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import ButtonBase from "@mui/material/ButtonBase";
import IconButton from "@mui/material/IconButton";
import Stack from "@mui/material/Stack";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import { CalendarCheck, CalendarClock, ChevronLeft, ChevronRight, Phone } from "lucide-react";
import { CHOSEN } from "../../theme";
import { byDay, dayKey, monthDays, timeOf } from "./calendar";
import { prettyPhone } from "./labels";
import { namesOf } from "./people";
import StagePill from "./StagePill";
import useDialOnPhone from "./useDialOnPhone";

const LOOK = {
  followUp: { label: "Follow-up", ...CHOSEN, dot: "primary.main" },
  late: { label: "Overdue", bg: "var(--red-bg)", text: "var(--red)", dot: "error.main" },
  meeting: { label: "Meeting", bg: "var(--blue-bg)", text: "var(--blue)", dot: "info.main" },
};
const lookOf = (e) => LOOK[e.late ? "late" : e.kind];
const WEEK = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const FITS = 3; // names in one day; of more, two and "+3 more"
const say = (date, options) => date.toLocaleDateString("en-IN", options);
const countOf = (events) =>
  [["followUp", "follow-up"], ["meeting", "meeting"]]
    .map(([kind, word]) => [events.filter((e) => e.kind === kind).length, word])
    .filter(([n]) => n)
    .map(([n, word]) => `${n} ${word}${n === 1 ? "" : "s"}`)
    .join(", ");
const Dot = ({ color }) => <Box component="span" aria-hidden sx={{ width: 7, height: 7, flexShrink: 0, borderRadius: "50%", bgcolor: color }} />;

// One day of the month. On a wide screen the names of its leads, on a small one a dot for each
function Day({ date, events, other, today, chosen, onChoose, onOpen }) {
  const shown = events.length > FITS ? events.slice(0, FITS - 1) : events;
  return (
    <Box
      sx={{
        position: "relative",
        minWidth: 0,
        minHeight: { xs: 58, lg: 104 },
        p: 0.5,
        display: "flex",
        flexDirection: "column",
        alignItems: { xs: "center", lg: "stretch" },
        gap: "3px",
        borderRight: 1,
        borderBottom: 1,
        borderColor: "divider",
        bgcolor: chosen ? "rgba(245,166,35,.08)" : other ? "var(--soft)" : "background.paper",
        boxShadow: chosen ? "inset 0 0 0 1.5px var(--mui-palette-primary-main)" : "none",
      }}
    >
      <ButtonBase
        aria-pressed={chosen}
        aria-current={today ? "date" : undefined}
        aria-label={[say(date, { weekday: "long", day: "numeric", month: "long" }), countOf(events) || "nothing"].join(", ")}
        onClick={onChoose}
        sx={{
          width: 24,
          height: 24,
          borderRadius: "50%",
          fontSize: 13,
          fontWeight: 500,
          color: today ? "primary.contrastText" : other ? "text.disabled" : "text.primary",
          bgcolor: today ? "primary.main" : "transparent",
          // the whole day can be pressed
          "&::after": { content: '""', position: "absolute", inset: 0 },
          "&.Mui-focusVisible": { outline: "2px solid", outlineColor: "primary.dark", outlineOffset: 1 },
          position: "static",
        }}
      >
        {date.getDate()}
      </ButtonBase>
      <Stack direction="row" aria-hidden sx={{ display: { lg: "none" }, gap: "3px", alignItems: "center", height: 14, fontSize: 11, color: "text.secondary" }}>
        {events.slice(0, 3).map((e, i) => (
          <Dot key={i} color={lookOf(e).dot} />
        ))}
        {events.length > 3 && `+${events.length - 3}`}
      </Stack>
      <Box sx={{ display: { xs: "none", lg: "contents" } }}>
        {shown.map((e) => (
          <ButtonBase
            key={`${e.lead._id} ${e.kind}`}
            title={[lookOf(e).label, timeOf(e), e.lead.businessName].filter(Boolean).join(", ")}
            onClick={() => onOpen(e.lead)}
            sx={{ zIndex: 1, display: "block", flexShrink: 0, height: 22, px: 0.75, borderRadius: 0.75, textAlign: "left", fontSize: 12.5, lineHeight: "22px", bgcolor: lookOf(e).bg, color: lookOf(e).text, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", opacity: other ? 0.65 : 1, "&:hover": { filter: "brightness(.96)" } }}
          >
            {e.lead.businessName}
          </ButtonBase>
        ))}
        {events.length > shown.length && <Typography aria-hidden sx={{ px: 0.75, fontSize: 12.5, lineHeight: "20px", color: "text.secondary" }}>{`+${events.length - shown.length} more`}</Typography>}
      </Box>
    </Box>
  );
}

// What is on the chosen day, to work through: call them, or put the follow-up on another day
function Row({ event, everyone, onOpen, onReschedule }) {
  const { lead, kind } = event;
  const dial = useDialOnPhone();
  const look = lookOf(event);
  const Icon = kind === "meeting" ? CalendarCheck : CalendarClock;
  return (
    <Box component="li" sx={{ position: "relative", display: "flex", alignItems: "flex-start", gap: 1, px: 1.5, py: 1.25, borderBottom: 1, borderColor: "divider", "&:hover": { bgcolor: "var(--soft)" } }}>
      <Box sx={{ width: 32, height: 32, flexShrink: 0, display: "grid", placeItems: "center", borderRadius: 1, bgcolor: look.bg, color: look.text }}>
        <Icon size={17} />
      </Box>
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <ButtonBase
          onClick={() => onOpen(lead)}
          sx={{ position: "static", display: "block", maxWidth: "100%", textAlign: "left", fontSize: 14.5, lineHeight: 1.4, fontWeight: 500, overflowWrap: "anywhere", "&::after": { content: '""', position: "absolute", inset: 0 }, "&.Mui-focusVisible": { textDecoration: "underline" } }}
        >
          {lead.businessName}
        </ButtonBase>
        <Typography color="textSecondary" sx={{ mb: 0.5, fontSize: 13, lineHeight: 1.4 }}>{[look.label, timeOf(event), everyone && namesOf(lead)].filter(Boolean).join(", ")}</Typography>
        <StagePill stage={lead.stage} sx={{ fontSize: 12.5, lineHeight: "18px" }} />
      </Box>
      <Stack direction="row" sx={{ zIndex: 1 }}>
        {kind === "followUp" && onReschedule && (
          <Tooltip title="Change the follow-up">
            <IconButton size="small" aria-label={`Change the follow-up of ${lead.businessName}`} onClick={(e) => onReschedule(lead, e.currentTarget)}>
              <CalendarClock size={16} />
            </IconButton>
          </Tooltip>
        )}
        {lead.phone && !lead.doNotContact && (
          <Tooltip title={`Call ${prettyPhone(lead.phone)} from your phone`}>
            <IconButton size="small" color="primary" aria-label={`Call ${lead.businessName}`} onClick={(e) => dial(lead, e)}>
              <Phone size={16} />
            </IconButton>
          </Tooltip>
        )}
      </Stack>
    </Box>
  );
}

// The leads by date: the month, and beside it (below it on small screens) the chosen day.
// only: one kind (calendar.js, KINDS) or "". everyone: whose each lead is, for who sees more than their own
export default function LeadCalendar({ leads, only, everyone, onOpen, onReschedule }) {
  const now = new Date();
  const today = dayKey(now);
  const [month, setMonth] = useState(() => new Date(now.getFullYear(), now.getMonth(), 1));
  const [chosen, setChosen] = useState(now);
  const days = useMemo(() => byDay(leads, only), [leads, only]);
  const go = (to) => {
    setMonth(new Date(to.getFullYear(), to.getMonth(), 1));
    setChosen(to.getFullYear() === now.getFullYear() && to.getMonth() === now.getMonth() ? now : to);
  };
  const list = days[dayKey(chosen)] || [];
  return (
    <Box sx={{ flex: "1 1 0", minHeight: 0, display: "grid", gridTemplateColumns: { xs: "minmax(0, 1fr)", lg: "minmax(0, 1fr) 300px" }, gridTemplateRows: { lg: "minmax(0, 1fr)" } }}>
      <Box sx={{ minWidth: 0, minHeight: 0, display: "flex", flexDirection: "column", overflowY: { lg: "auto" } }}>
        <Stack direction="row" sx={{ alignItems: "center", flexWrap: "wrap", gap: 1, px: 1.5, py: 1 }}>
          <IconButton size="small" aria-label="Month before" onClick={() => go(new Date(month.getFullYear(), month.getMonth() - 1, 1))}>
            <ChevronLeft size={20} />
          </IconButton>
          <Typography component="h2" aria-live="polite" sx={{ minWidth: 132, textAlign: "center", fontSize: 16, fontWeight: 500 }}>
            {say(month, { month: "long", year: "numeric" })}
          </Typography>
          <IconButton size="small" aria-label="Month after" onClick={() => go(new Date(month.getFullYear(), month.getMonth() + 1, 1))}>
            <ChevronRight size={20} />
          </IconButton>
          <Button size="small" variant="outlined" color="inherit" onClick={() => go(now)} sx={{ borderColor: "divider" }}>
            Today
          </Button>
          <Stack direction="row" sx={{ ml: { sm: "auto" }, gap: 1.5, fontSize: 13, color: "text.secondary" }}>
            {Object.entries(LOOK).map(([key, { label, dot }]) => (
              <Box key={key} component="span" sx={{ display: "inline-flex", alignItems: "center", gap: 0.75 }}>
                <Dot color={dot} />
                {label}
              </Box>
            ))}
          </Stack>
        </Stack>
        <Box aria-hidden sx={{ display: "grid", gridTemplateColumns: "repeat(7, minmax(0, 1fr))", borderTop: 1, borderBottom: 1, borderColor: "divider", bgcolor: "var(--soft)" }}>
          {WEEK.map((d) => (
            <Box key={d} sx={{ py: 0.75, textAlign: "center", fontSize: 13, color: "text.secondary" }}>{d}</Box>
          ))}
        </Box>
        <Box sx={{ flex: { lg: "1 0 auto" }, display: "grid", gridTemplateColumns: "repeat(7, minmax(0, 1fr))", gridAutoRows: { lg: "minmax(104px, 1fr)" }, "& > :nth-of-type(7n)": { borderRight: 0 } }}>
          {monthDays(month).map((d) => {
            const key = dayKey(d);
            return <Day key={key} date={d} events={days[key] || []} other={d.getMonth() !== month.getMonth()} today={key === today} chosen={key === dayKey(chosen)} onChoose={() => setChosen(d)} onOpen={onOpen} />;
          })}
        </Box>
      </Box>
      <Box component="section" aria-label="The chosen day" sx={{ minWidth: 0, minHeight: 0, display: "flex", flexDirection: "column", borderLeft: { lg: 1 }, borderColor: { lg: "divider" } }}>
        <Box sx={{ px: 1.5, py: 1.25, borderBottom: 1, borderColor: "divider" }}>
          <Typography component="h3" sx={{ fontSize: 15, fontWeight: 500 }}>{say(chosen, { weekday: "long", day: "numeric", month: "long" })}</Typography>
          <Typography color="textSecondary" sx={{ fontSize: 13 }}>{countOf(list) || "Nothing on this day"}</Typography>
        </Box>
        <Box component="ul" sx={{ m: 0, p: 0, listStyle: "none", overflowY: { lg: "auto" } }}>
          {list.map((e) => (
            <Row key={`${e.lead._id} ${e.kind}`} event={e} everyone={everyone} onOpen={onOpen} onReschedule={onReschedule} />
          ))}
        </Box>
      </Box>
    </Box>
  );
}
