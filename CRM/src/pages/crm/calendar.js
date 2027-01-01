// The days of the leads calendar, and what is on each (calendar.check.js)
import { isClosed } from "./pipelineStages.js";

const KEY = new Intl.DateTimeFormat("en-CA", { year: "numeric", month: "2-digit", day: "2-digit" });
export const dayKey = (date) => KEY.format(new Date(date)); // "2027-01-05", in the time of this computer

// The whole weeks a month is shown in, from Sunday as in the date fields
export const monthDays = (month) => {
  const first = new Date(month.getFullYear(), month.getMonth(), 1);
  const before = first.getDay();
  const weeks = Math.ceil((before + new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate()) / 7);
  return Array.from({ length: weeks * 7 }, (_, i) => new Date(month.getFullYear(), month.getMonth(), i - before + 1));
};

export const KINDS = { followUp: "Follow-ups", meeting: "Meetings" };
// { day: [{ lead, kind, at, late }] }, each day in the order of its time. A closed lead has no follow-up, and only
// the meetings it had. only: one of KINDS, or "" for both
export const byDay = (leads, only = "", now = new Date()) => {
  const today = dayKey(now);
  const days = {};
  const add = (lead, kind, at) => {
    if (!at || (only && only !== kind)) return;
    const day = dayKey(at);
    (days[day] ||= []).push({ lead, kind, at: new Date(at), late: kind === "followUp" && day < today });
  };
  for (const l of leads) {
    if (!isClosed(l)) add(l, "followUp", l.nextFollowUpAt);
    if (!isClosed(l) || new Date(l.meetingAt) < now) add(l, "meeting", l.meetingAt);
  }
  for (const list of Object.values(days)) list.sort((a, b) => a.at - b.at);
  return days;
};
// Only a time somebody chose. A date without one is kept as noon (dateToApi), and a follow-up the CRM set by
// itself has the seconds of the call before it
export const timeOf = ({ at, kind }) => (kind === "followUp" && (at % 60000 || (at.getHours() === 12 && !at.getMinutes())) ? "" : at.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" }));
