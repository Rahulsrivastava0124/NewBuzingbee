import { count } from "../../utils/plan";

export const STATUS = {
  draft: { label: "Draft", color: "default" },
  scheduled: { label: "Scheduled", color: "info" },
  sending: { label: "Sending", color: "warning" },
  completed: { label: "Completed", color: "success" },
  stopped: { label: "Stopped", color: "error" },
};
// One person's message
export const STATE = {
  waiting: { label: "Waiting", color: "default" },
  sending: { label: "Waiting", color: "default" },
  sent: { label: "Sent", color: "default" },
  delivered: { label: "Delivered", color: "info" },
  read: { label: "Read", color: "success" },
  failed: { label: "Failed", color: "error" },
  skipped: { label: "Left out", color: "warning" },
};
const LEFT = {
  noYes: "haven't said yes to offers",
  stopped: "wrote STOP",
  enough: "got 2 offers this week",
  doNotContact: "are marked do not contact",
  noPhone: "have no mobile number",
  same: "have the same number as another lead",
};
// "8 haven't said yes to offers", for each reason somebody is left out
export const leftText = (left) => Object.entries(LEFT).filter(([k]) => left[k]).map(([k, text]) => `${left[k]} ${text}`);

// Of the messages that went out, how many reached the phone; null before any did
export const rateOf = ({ people, waiting, delivered }) => (people - waiting > 0 ? Math.round((delivered / (people - waiting)) * 100) : null);
export const hasStarted = (c) => !["draft", "scheduled"].includes(c.status);
export const peopleText = (n) => (n === 1 ? "1 person" : count(n, "person").replace("persons", "people"));

// Shown in the demo company (useDemo) until it makes its first campaign, always marked as an example. Never saved, and nobody gets it
const demoPeople = ["Asha Traders", "Rao Foods", "Green Leaf Cafe", "Mehta Textiles", "City Dental", "Sunrise School", "Kumar Motors", "Bloom Salon", "Patel Sweets", "Star Gym"].flatMap((name, i) =>
  ["", " 2"].map((more, j) => {
    const n = i * 2 + j;
    return { id: `demo-${n}`, name: name + more, phone: `90000000${String(n).padStart(2, "0")}`, state: n === 19 ? "failed" : n > 14 ? "delivered" : "read", error: n === 19 ? "This number is not on WhatsApp" : "", answer: n < 6 ? "reply" : "" };
  }),
);
const demoCount = (test) => demoPeople.filter(test).length;
export const DEMO = {
  people: demoPeople,
  campaign: {
    id: "demo",
    name: "New year offer",
    template: { name: "new_year_offer" },
    status: "completed",
    counts: {
      people: demoPeople.length,
      waiting: 0,
      skipped: 0,
      stops: 0,
      delivered: demoCount((p) => p.state !== "failed"),
      read: demoCount((p) => p.state === "read"),
      replied: demoCount((p) => p.answer),
      failed: demoCount((p) => p.state === "failed"),
    },
  },
};
