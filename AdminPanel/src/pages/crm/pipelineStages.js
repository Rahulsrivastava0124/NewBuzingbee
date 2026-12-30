// Shared by the Sales Pipeline page and its board

// Whole rupees, as on the reference board: ₹1,20,000
export const inr = (n) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(Number(n) || 0);
// A lead's deal value is its proposal value; the budget is kept apart (opt-in on cards)
export const dealValue = (lead) => Number(lead.proposalValue) || 0;

// One colour per stage, everywhere it shows (board, stage bar, labels, funnel): new, won and lost
// are fixed, the stages in between take the next colour by their place in the whole stage list
const FIXED_COLORS = { new: "#5b6477", won: "#16a34a", lost: "#dc2626" };
const STAGE_COLORS = ["#1d8ae8", "#7c3aed", "#4f46e5", "#ca9a04", "#d9580f", "#0891b2", "#be185d", "#0f766e"];
export const stageColor = (value, index) => FIXED_COLORS[value] || STAGE_COLORS[Math.max(0, index - 1) % STAGE_COLORS.length];

// Chevron shapes for a row of stages: the first has a flat left edge, the rest a notch;
// on the board the last one ends flat, in line with its column
export const FIRST_ARROW = "polygon(0 0, calc(100% - 14px) 0, 100% 50%, calc(100% - 14px) 100%, 0 100%)";
export const NEXT_ARROW = "polygon(0 0, calc(100% - 14px) 0, 100% 50%, calc(100% - 14px) 100%, 0 100%, 14px 50%)";
export const LAST_ARROW = "polygon(0 0, 100% 0, 100% 100%, 0 100%, 14px 50%)";
