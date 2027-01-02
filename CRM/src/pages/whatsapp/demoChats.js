// Shown in the demo company's Messages (useDemo) until the first real chat, marked as an example once opened. Never saved, and nothing can be
// sent to them. phone is not a number on purpose, so none can be mistaken for somebody's.
const before = (minutes) => new Date(Date.now() - minutes * 60000).toISOString();
const DAY = 24 * 60;
const OFFER = (name) => `Hi ${name}, happy new year! Get 20% off on every order this week.`;

// [name, [[minutes ago, "in" or "out", words, status or the answers to press]]], oldest message first
const TALKS = [
  ["Asha Traders", [
    [50, "out", OFFER("Asha"), ["Tell me more", "Not now"]],
    [42, "in", "Tell me more"],
    [40, "out", "It is for all products, till Sunday. Shall I send you the price list?", "read"],
    [6, "in", "Yes please. Also, do you deliver to Indore?"],
  ]],
  ["Rao Foods", [
    [190, "in", "Hello, I saw your ad. What is the price for 50 boxes?"],
    [184, "out", "Hello! 50 boxes are ₹12,500 with delivery.", "read"],
    [180, "in", "Ok, please call me at 5"],
    [176, "out", "Sure, I will call you at 5 pm today.", "read"],
  ]],
  ["Green Leaf Cafe", [
    [DAY + 90, "out", "Your order is packed and leaves today. It reaches you in 2 days.", "read"],
    [DAY + 60, "in", "Thank you!"],
    [DAY + 55, "out", "Happy to help. Write here if you need anything.", "delivered"],
  ]],
  ["City Dental", [
    [3 * DAY, "out", OFFER("Doctor"), "delivered"],
  ]],
];

export const DEMO_CHATS = TALKS.map(([name, talk], i) => {
  const phone = `demo-${i + 1}`;
  const messages = talk.map(([minutes, direction, text, more], at) => ({
    id: `${phone}-${at}`,
    direction,
    text,
    at: before(minutes),
    status: Array.isArray(more) ? "read" : more,
    options: Array.isArray(more) ? more : undefined,
  }));
  return { ...messages.at(-1), phone, name, messages };
});
export const demoChat = (phone) => DEMO_CHATS.find((c) => c.phone === phone);
