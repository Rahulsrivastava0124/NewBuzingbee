// Shared by the Sales Pipeline page and its board

// Whole rupees, as on the reference board: ₹1,20,000
export const inr = (n) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(Number(n) || 0);
// A lead's deal value is its proposal value; the budget is kept apart (opt-in on cards)
export const dealValue = (lead) => Number(lead.proposalValue) || 0;

// Solid header colours: new, won and lost are fixed, the stages in between take
// the next colour of the set by position (admins can add stages)
const FIXED_COLORS = { new: "#5b6477", won: "#16a34a", lost: "#dc2626" };
const STAGE_COLORS = ["#1d8ae8", "#7c3aed", "#4f46e5", "#ca9a04", "#d9580f", "#0891b2", "#be185d", "#0f766e"];
export const stageColor = (value, index) => FIXED_COLORS[value] || STAGE_COLORS[Math.max(0, index - 1) % STAGE_COLORS.length];
