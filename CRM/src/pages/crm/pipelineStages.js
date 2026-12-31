// Shared by the Sales Pipeline page and its board

// Whole rupees, as on the reference board: ₹1,20,000
export const inr = (n) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(Number(n) || 0);
// A lead's deal value is its proposal value; the budget is kept apart (opt-in on cards)
export const dealValue = (lead) => Number(lead.proposalValue) || 0;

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

// Chevron shapes for a row of stages: the first has a flat left edge, the rest a notch;
// on the board the last one ends flat, in line with its column
export const FIRST_ARROW = "polygon(0 0, calc(100% - 14px) 0, 100% 50%, calc(100% - 14px) 100%, 0 100%)";
export const NEXT_ARROW = "polygon(0 0, calc(100% - 14px) 0, 100% 50%, calc(100% - 14px) 100%, 0 100%, 14px 50%)";
export const LAST_ARROW = "polygon(0 0, 100% 0, 100% 100%, 0 100%, 14px 50%)";
