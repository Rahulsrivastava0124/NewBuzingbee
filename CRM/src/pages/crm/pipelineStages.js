// Shared by the Sales Pipeline page and its board

// Whole rupees, as on the reference board: ₹1,20,000
export const inr = (n) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(Number(n) || 0);
// A lead's deal value is its proposal value; the budget is kept apart (opt-in on cards)
export const dealValue = (lead) => Number(lead.proposalValue) || 0;

// Nobody has to be called any more
export const isClosed = (l) => l.stage === "won" || l.stage === "lost" || l.temperature === "not-qualified" || Boolean(l.doNotContact);

// One colour per stage, everywhere it shows (board, stage bar, labels, funnel): new, won and lost
// are fixed, the stages in between take the next colour by their place in the whole stage list
const FIXED_COLORS = { new: "#2563eb", won: "#16a34a", lost: "#dc2626" };
const STAGE_COLORS = ["#0891b2", "#7c3aed", "#4f46e5", "#ca9a04", "#d9580f", "#1d8ae8", "#be185d", "#0f766e"];
export const stageColor = (value, index) => FIXED_COLORS[value] || STAGE_COLORS[Math.max(0, index - 1) % STAGE_COLORS.length];

// A telecaller works with six stages, whatever the company's own list is. Every stage falls in
// one of them, so their counts add up to all their leads; the lead keeps its real stage, and
// moving it puts it in the stage named here. Gives { list, shown: { real stage: one of the six } }
export const callerStages = (stages) => {
  const meeting = stages.find((s) => s.milestone === "meeting")?.value;
  const from = stages.findIndex((s) => s.value === meeting || s.milestone === "proposal" || s.value === "negotiation");
  const fixed = ["new", "contacted", "won", "lost", meeting];
  const later = from < 0 ? [] : stages.slice(from).filter((s) => !fixed.includes(s.value));
  const talks = (later.find((s) => s.value === "negotiation") || later.at(-1))?.value;
  const labels = [["new", "New leads"], ["contacted", "Follow up"], [meeting, "Meeting booked"], [talks, "Negotiation"], ["won", "Converted"], ["lost", "Closed"]];
  return {
    list: labels.flatMap(([value, label]) => stages.filter((s) => s.value === value).map((s) => ({ ...s, label }))),
    shown: Object.fromEntries(stages.map((s) => [s.value, fixed.includes(s.value) ? s.value : later.includes(s) ? talks : "contacted"])),
  };
};

// The stages in the order someone dragged them to (`order`: their values). One that isn't in it,
// such as a stage the company added later, comes right after the stage it follows in the list.
export const inOrder = (stages, order) => {
  const out = order.map((v) => stages.find((s) => s.value === v)).filter(Boolean);
  stages.forEach((s, i) => {
    if (!out.includes(s)) out.splice(out.indexOf(stages[i - 1]) + 1, 0, s);
  });
  return out;
};

// The new order after one of the `shown` stages was dragged from one place to another (as values);
// the stages that aren't on screen keep their place among them
export const moved = (stages, shown, from, to) => {
  const values = shown.map((s) => s.value);
  const on = new Set(values);
  values.splice(to, 0, ...values.splice(from, 1));
  return stages.map((s) => (on.has(s.value) ? values.shift() : s.value));
};

// The arrows someone makes for themselves: a name for some of the leads, by date, stage or temperature.
// They stand beside the stages and look like them, but a lead's stage is never one of these.
export const OWN_COLOR = "#475569";
export const ARROW_DATES = {
  added: { label: "Added", at: (l) => l.createdAt },
  assigned: { label: "Assigned", at: (l) => l.assignedAt || l.createdAt },
  followUp: { label: "Follow-up", at: (l) => l.nextFollowUpAt },
  contacted: { label: "Last contacted", at: (l) => l.lastContactAt },
};
export const ARROW_WHENS = { today: "Today", yesterday: "Yesterday", week: "Last 7 days", month: "This month" };
// Ready to add from the menu
export const READY_ARROWS = [
  { value: "own:today", label: "Today's leads", date: "added", when: "today" },
  { value: "own:assigned", label: "Assigned today", date: "assigned", when: "today" },
];
// The stages an own arrow shows, none is any. One saved before it could be several is a single name
export const arrowStages = (arrow) => [].concat(arrow.stage || []);
// Is a lead in this arrow, a stage or one of their own?
export const arrowTest = (arrow, stageOf, now = new Date()) => {
  const day = (d, m = now.getMonth()) => new Date(now.getFullYear(), m, d);
  const today = now.getDate();
  const [from, to] = {
    today: [day(today), day(today + 1)],
    yesterday: [day(today - 1), day(today)],
    week: [day(today - 6), day(today + 1)],
    month: [day(1), day(1, now.getMonth() + 1)],
  }[arrow.when] || [];
  const at = arrow.own && ARROW_DATES[arrow.date]?.at;
  const stages = arrow.own ? arrowStages(arrow) : [arrow.value].filter(Boolean);
  const inTime = (date) => Boolean(date) && new Date(date) >= from && new Date(date) < to;
  return (l) => (!at || inTime(at(l))) && (!stages.length || stages.includes(stageOf(l.stage))) && (!arrow.temperature || l.temperature === arrow.temperature);
};

// Chevron shapes for a row of stages: the first has a flat left edge, the rest a notch;
// on the board the last one ends flat, in line with its column
export const FIRST_ARROW = "polygon(0 0, calc(100% - 14px) 0, 100% 50%, calc(100% - 14px) 100%, 0 100%)";
export const NEXT_ARROW = "polygon(0 0, calc(100% - 14px) 0, 100% 50%, calc(100% - 14px) 100%, 0 100%, 14px 50%)";
export const LAST_ARROW = "polygon(0 0, 100% 0, 100% 100%, 0 100%, 14px 50%)";
