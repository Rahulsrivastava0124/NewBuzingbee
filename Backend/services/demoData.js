// Example telecallers, phones, leads, calls and forms for the company BuzingBee shows to buyers (Company.demo),
// so its Dashboard, Leads and Reports have something in them. Real records, but each carries a mark it can
// be found by again, and clearDemo takes out exactly those. Nobody can be reached through them: the
// numbers start with 5 (no Indian mobile does) and the emails end in .invalid / .example.
// Both run inside inCompany(company).
const crypto = require("crypto");
const mongoose = require("mongoose");
const Admin = require("../models/Admin");
const CallRecord = require("../models/CallRecord");
const CallTask = require("../models/CallTask");
const { nextLeadIds, nextSequence } = require("../models/Counter");
const Device = require("../models/Device");
const Lead = require("../models/Lead");
const Leave = require("../models/Leave");
const Notice = require("../models/Notice");
const Payslip = require("../models/Payslip");
const WebForm = require("../models/WebForm");
const { getLeadOptions } = require("./leadOptions");
const { readForm } = require("./webForms");
const { DAY_MS, dayRange } = require("../utils/days");
const { companyKey, currentCompany } = require("../utils/tenant");

const MARK = "example-"; // Device.deviceId and CallRecord.sourceCallId; a lead has `example`
const MAIL = ".example.invalid"; // the telecallers
const PEOPLE = 120;
const DAYS = 110; // how far back it goes
const MIN = 60000;

// On the Forms page, and one on the API page. entries: how many leads it says it brought
const FORMS = [
  { name: "Website contact form", title: "Talk to us", button: "Call me back", source: "website", entries: 38, fields: [{ ref: "email", label: "Email" }, { ref: "message", label: "What do you need?" }] },
  { name: "Get a quote", title: "Get a free quote", button: "Get my quote", source: "website", entries: 21, fields: [{ ref: "q_budget", label: "Your budget", type: "select", options: ["Under ₹50000", "₹50000 to ₹1 lakh", "Over ₹1 lakh"] }, { ref: "message", label: "Tell us about the work" }] },
  { name: "Instagram offer", title: "New year offer: 20% off", button: "Claim the offer", source: "other", entries: 14, fields: [] },
  { kind: "api", name: "Our mobile app", source: "website", entries: 9, fields: [{ ref: "email", label: "Email" }] },
];
const PHONES = ["Samsung Galaxy A15", "Redmi Note 13", "Vivo Y28", "Realme 12", "Moto G54"];
const CALLERS = ["Neha Singh", "Aman Verma", "Pooja Yadav", "Rohit Das", "Kavita Nair", "Imran Khan"];
const BRANDS = ["Asha", "Shree", "Sunrise", "Green Leaf", "Royal", "City", "Om", "Lakshmi", "Galaxy", "Silver", "New India", "Metro", "Anand", "Blue Star", "Ganesh", "Classic", "Krishna", "Golden", "Star", "Prime", "Urban", "Sai", "National", "Diamond"];
const KINDS = [["Traders", "Retail"], ["Foods", "Food"], ["Textiles", "Textiles"], ["Dental Care", "Healthcare"], ["Interiors", "Interiors"], ["Academy", "Education"], ["Motors", "Automobile"], ["Electronics", "Electronics"], ["Travels", "Travel"], ["Builders", "Real estate"]];
const FIRST = ["Rajesh", "Sunita", "Vikas", "Meena", "Arjun", "Priya", "Suresh", "Anita", "Deepak", "Ritu", "Manish", "Farah", "Nitin", "Geeta", "Harsh", "Sneha", "Alok", "Divya", "Tarun", "Rekha"];
const LAST = ["Mehta", "Rao", "Joshi", "Patel", "Kapoor", "Mishra", "Iyer", "Chauhan", "Bansal", "Shaikh", "Reddy", "Saxena", "Pillai"];
const TALKED = ["Asked for the price list", "Interested, wants to talk to the partner first", "Explained the plan, sending the details", "Asked to call again in the evening", "Wants a discount on the yearly plan", "Happy with the details, moving ahead"];

// The same numbers every time, so a fill can be checked
const dice = (seed) => () => {
  seed = (seed * 1103515245 + 12345) % 2147483648;
  return seed / 2147483648;
};

// What is written, worked out without the database.
// callers: [{ _id, username, device }]; options: getLeadOptions()
const plan = ({ callers, options, now = new Date() }) => {
  const roll = dice(7);
  const pick = (list) => list[Math.floor(roll() * list.length)];
  const today = dayRange(1, now).today.getTime();
  // that many days ago, between 10 am and 6:30 pm; today only what is already over
  const on = (daysAgo) =>
    new Date(daysAgo ? today - daysAgo * DAY_MS + (600 + Math.floor(roll() * 510)) * MIN : today + Math.floor(roll() * (now - today)));
  const past = (time) => new Date(Math.min(time, now));
  const middle = options.stages.filter((s) => !["new", "won", "lost"].includes(s.value));
  const sources = options.sources.map((s) => s.value);

  let open = 0;
  const leads = Array.from({ length: PEOPLE }, (_, i) => {
    const age = Math.round((i / (PEOPLE - 1)) ** 1.6 * DAYS); // more of them lately
    const createdAt = on(age);
    const r = roll();
    const fresh = [14, 22].includes(i); // won today, so "Won this month" has some on the 1st too
    const stage =
      age < 1 ? "new"
      : fresh ? "won"
      : age < 3 ? "contacted"
      : r < (age > 20 ? 0.3 : 0.1) ? "won"
      : r < (age > 20 ? 0.5 : 0.18) ? "lost"
      : r < 0.25 && age <= 20 ? "new"
      : pick(middle).value;
    const closed = ["won", "lost"].includes(stage);
    const closedAt = closed ? (fresh ? on(0) : past(createdAt.getTime() + (5 + roll() * 12) * DAY_MS)) : null;
    const until = closedAt || now;
    const place = stage === "won" ? middle.length - 1 : middle.findIndex((s) => s.value === stage);
    const got = Object.fromEntries(
      middle.slice(0, place + 1).flatMap((s, at) => (s.milestone ? [[s.milestone, new Date(createdAt.getTime() + ((until - createdAt) * (at + 1)) / (place + 2))]] : [])),
    );
    const first = FIRST[(i * 7) % FIRST.length];
    const [kind, industry] = KINDS[(i * 7) % KINDS.length];
    const brand = BRANDS[i % BRANDS.length];
    const value = got.proposal || stage === "won" ? 5000 * (4 + Math.floor(roll() * 22)) : null;
    const n = closed ? 0 : open++;
    // open ones: a few late, some for today, the rest over the next days
    const followUp = closed ? null : new Date(today + 12 * 60 * MIN + (n < 6 ? 0 : n < 10 ? -(n - 5) : 1 + (n % 10)) * DAY_MS);
    return {
      _id: new mongoose.Types.ObjectId(),
      example: true,
      businessName: `${brand} ${kind}`,
      contactPerson: `${first} ${LAST[(i * 5) % LAST.length]}`,
      phone: `55500${10000 + i * 137}`,
      email: `${first.toLowerCase()}@${`${brand} ${kind}`.toLowerCase().replace(/ /g, "-")}.example`,
      source: pick(sources),
      industry,
      owner: callers[i % callers.length]._id,
      stage,
      temperature: value ? "hot" : got.qualified ? "warm" : "cold",
      interest: value ? "high" : got.qualified ? "medium" : "",
      ...(value && { proposalValue: value, budget: { type: "disclosed", amount: value } }),
      lostReason: stage === "lost" ? pick(options.lostReasons).value : "",
      createdAt,
      wonAt: stage === "won" ? closedAt : null,
      closedAt, // ours: no calls after it
      qualifiedAt: got.qualified || null,
      meetingBookedAt: got.meeting || null,
      proposalSentAt: got.proposal || null,
      meetingAt: middle[place]?.milestone === "meeting" && !closed ? new Date(today + (1 + (i % 4)) * DAY_MS + 15 * 60 * MIN) : null,
      nextFollowUpAt: followUp,
      followUpSentFor: followUp, // WhatsApp doesn't write to them
      nextAction: closed ? "" : stage === "new" ? "Make the first call" : value ? "Ask for the decision" : "Send the details",
      activities: [],
      contactAttempts: 0,
    };
  });

  const calls = [];
  const addCall = (lead, startedAt) => {
    const caller = callers.find((c) => c._id === lead.owner);
    const r = roll();
    const direction = r < 0.9 ? "outbound" : r < 0.96 ? "inbound" : "missed";
    const durationSec = direction !== "missed" && roll() < 0.65 ? 30 + Math.floor(roll() * 390) : 0;
    const call = {
      _id: new mongoose.Types.ObjectId(),
      admin: caller._id,
      device: caller.device,
      lead: lead._id,
      direction,
      phone: lead.phone,
      phoneLast10: lead.phone,
      startedAt,
      durationSec,
      outcome: direction === "missed" ? "" : durationSec ? "connected" : "no-answer",
      result: CallRecord.callResult({ direction, durationSec }),
      sourceCallId: `${MARK}${calls.length}`,
    };
    calls.push(call);
    lead.activities.push({
      type: durationSec ? "conversation" : "call",
      note: durationSec ? pick(TALKED) : direction === "missed" ? "Missed their call" : "No answer",
      at: startedAt,
      by: caller._id,
      byName: caller.username,
      callRecord: call._id,
    });
  };
  // everyone past the first stage was called soon after they came
  const called = leads.filter((l) => l.stage !== "new");
  for (const l of called) addCall(l, past(l.createdAt.getTime() + (5 + roll() * 90) * MIN));
  for (let d = DAYS; d >= 0; d -= 1) {
    const start = today - d * DAY_MS;
    if (d && new Date(start + DAY_MS / 2).getUTCDay() === 0) continue; // Sundays off
    const there = called.filter((l) => l.createdAt < start && (!l.closedAt || l.closedAt > start + DAY_MS));
    const many = Math.min(there.length, 4 + Math.floor(roll() * 6), Math.ceil(there.length / 3) + 1);
    for (let k = d ? many : Math.min(there.length, 9); k > 0; k -= 1) addCall(there.splice(Math.floor(roll() * there.length), 1)[0], on(d));
  }
  for (const l of called) {
    l.activities.sort((a, b) => a.at - b.at);
    Object.assign(l, { firstContactAt: l.activities[0].at, lastContactAt: l.activities.at(-1).at, contactAttempts: l.activities.length });
  }
  return { leads: leads.map(({ closedAt: _closedAt, ...l }) => l), calls };
};

const clearDemo = async () => {
  const [people, leads, phones] = await Promise.all([
    Admin.distinct("_id", { email: { $regex: `${MAIL.replace(/\./g, "\\.")}$` } }),
    Lead.distinct("_id", { example: true }),
    Device.distinct("_id", { deviceId: { $regex: `^${MARK}` } }),
  ]);
  const theirs = { $in: people };
  // what was made by hand stays, without the ones that go
  await Lead.updateMany({ example: { $ne: true }, owner: theirs }, { $set: { owner: null } });
  await Lead.updateMany({ partner: theirs }, { $set: { partner: null } });
  await CallRecord.deleteMany({ $or: [{ device: { $in: phones } }, { admin: theirs }] });
  await CallRecord.updateMany({ lead: { $in: leads } }, { $set: { lead: null } });
  await CallTask.deleteMany({ $or: [{ lead: { $in: leads } }, { assignee: theirs }] });
  await Notice.deleteMany({ $or: [{ lead: { $in: leads } }, { to: theirs }] });
  await Promise.all([Leave, Payslip].map((Model) => Model.deleteMany({ admin: theirs })));
  await Lead.deleteMany({ example: true });
  await WebForm.deleteMany({ example: true });
  await Device.deleteMany({ _id: { $in: phones } });
  await Admin.deleteMany({ _id: theirs });
};

// telecallers: the most the plan allows, null for any. Filled again, it starts over with today's dates
const fillDemo = async ({ telecallers }) => {
  await clearDemo();
  const [options, names, working] = await Promise.all([getLeadOptions(), Admin.distinct("username"), Admin.countDocuments({ "telecaller.enabled": true })]);
  const room = telecallers === null ? PHONES.length : Math.max(1, Math.min(PHONES.length, telecallers - working));
  const at = `${String(currentCompany()).slice(-6)}${MAIL}`;
  const callers = [];
  for (const username of CALLERS.filter((n) => !names.includes(n)).slice(0, room)) {
    const number = `555009000${callers.length + 1}`;
    const person = await new Admin({
      username,
      email: `${username.split(" ")[0].toLowerCase()}@${at}`,
      role: "team",
      showBills: false,
      telecaller: {
        enabled: true,
        callingNumber: number,
        empId: `EMP${String(await nextSequence(companyKey("empId"))).padStart(3, "0")}`,
        salary: 18000,
        incentivePct: 2,
        joinedOn: new Date(Date.now() - (DAYS + 10) * DAY_MS),
      },
    }).save();
    const on = { callLog: true, audio: true, callPhone: true, notifications: true, location: true, backgroundLocation: true, microphone: true };
    const ahead = new Date(Date.now() + 90 * DAY_MS); // no app reports for it, so it would be "offline" in two hours
    const phone = await new Device({
      admin: person._id,
      deviceId: `${MARK}${person._id}`,
      phoneNumbers: [number],
      model: PHONES[callers.length],
      deviceName: `${username.split(" ")[0]}'s phone`,
      osVersion: "14",
      consentRecordingAt: new Date(),
      lastSeenAt: ahead,
      lastHeartbeatAt: ahead,
      health: { lastSyncOk: true, permissions: on, recorderConfigured: true, inAppRecorder: true, batteryExempt: true },
    }).save();
    callers.push({ _id: person._id, username, device: phone._id });
  }
  if (!callers.length) throw new Error("No name is free for an example telecaller");
  const { leads, calls } = plan({ callers, options });
  const ids = await nextLeadIds(leads.length); // in one go: one by one is slow with the database far away
  leads.reverse().forEach((lead, i) => (lead.leadId = ids[i])); // oldest first
  await Lead.create(leads);
  await CallRecord.create(calls);
  const forms = FORMS.map(({ kind = "form", entries, ...form }, i) => ({
    ...readForm(form, options).value,
    kind,
    key: crypto.randomBytes(12).toString("hex"),
    received: entries,
    lastAt: new Date(Date.now() - i * DAY_MS),
    example: true,
  }));
  await WebForm.create(forms);
  return { leads: leads.length, calls: calls.length, telecallers: callers.length, forms: forms.length };
};

module.exports = { fillDemo, clearDemo };
