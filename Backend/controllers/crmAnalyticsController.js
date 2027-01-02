// GET /crm/analytics?days=1|7|30|84 — how leads and calls are going, for the graphs on the CRM's Dashboard.
// GET /crm/reports?by=month|day|person|source&from=2026-01&to=2026-12&person=<id> — the same
// numbers as a table, for its Reports page.
// "All leads" sees the whole company and who did what; everyone else their own numbers.
const mongoose = require("mongoose");
const Admin = require("../models/Admin");
const CallRecord = require("../models/CallRecord");
const Lead = require("../models/Lead");
const { layouts } = require("../services/dashboardLayout");
const { getLeadOptions, getStages } = require("../services/leadOptions");
const { IST_TZ, dayOf, hourOf, dayRange, monthRange } = require("../utils/days");
const { ok, fail } = require("../utils/respond");

// What the CRM's Dashboard can be made of (CRM/src/pages/Dashboard.jsx), and what it starts with
const STANDARD = [
  "newToday", "dueToday", "late", "calls", "won", // the number cards
  "stages", "campaigns", "leadsTrend", "callsTrend", "funnel", "sources", "bestTime", "people",
];
const { layoutOf, saveWidgets } = layouts({
  widgets: [...STANDARD, "open", "answered"],
  standard: STANDARD,
  sizes: true,
  isBoss: (admin) => admin.isOwner,
  notBoss: "Only the owner can change it for everyone",
});

const sum = (list, get) => list.reduce((s, x) => s + get(x), 0);

// How far each lead got, as the company names its stages. A stage list without one of these
// milestones simply has no such step. `stage` and `place` (in the stage list) give a step its
// colour: the one the stage has on the board.
const stepsFor = (stages) => {
  const step = (find, reached) => {
    const place = stages.findIndex(find);
    return place >= 0 && { stage: stages[place].value, place, label: stages[place].label, reached };
  };
  return [
    { stage: "new", place: 0, label: "New leads", reached: () => true },
    step((s) => s.value === "contacted", (l) => l.firstContactAt),
    step((s) => s.milestone === "qualified", (l) => l.qualifiedAt),
    step((s) => s.milestone === "meeting", (l) => l.meetingBookedAt),
    step((s) => s.milestone === "proposal", (l) => l.proposalSentAt),
    step((s) => s.value === "won", (l) => l.dealStatus === "won"),
  ].filter(Boolean);
};
// A lead that reached a later step counts in every earlier one, so the steps only go down
const countSteps = (leads, steps) => {
  const levels = leads.map((l) => steps.findLastIndex((s) => s.reached(l)));
  return steps.map(({ reached: _reached, ...s }, i) => ({ ...s, n: levels.filter((level) => level >= i).length }));
};

// calls: grouped rows { day, hour, admin, period, n, answered, seconds } of outgoing calls
const summarise = ({ leads, calls, stages, sources, people, range }) => {
  const created = { now: [], before: [] };
  const won = { now: [], before: [] };
  for (const l of leads) {
    created[range.periodOf(l.createdAt)]?.push(l);
    if (l.dealStatus === "won") won[range.periodOf(l.wonAt)]?.push(l);
  }
  const rows = { now: calls.filter((c) => c.period === "now"), before: calls.filter((c) => c.period === "before") };
  const totals = (p) => ({
    leads: created[p].length,
    calls: sum(rows[p], (c) => c.n),
    answered: sum(rows[p], (c) => c.answered),
    won: won[p].length,
    wonValue: sum(won[p], (l) => l.proposalValue || 0),
  });
  const tally = (list) => ({ calls: sum(list, (c) => c.n), answered: sum(list, (c) => c.answered) });
  const leadDays = created.now.map((l) => dayOf(l.createdAt));

  return {
    now: totals("now"),
    before: totals("before"),
    // today alone goes by its hours so far
    daily:
      range.days === 1
        ? Array.from({ length: range.hour + 1 }, (_, hour) => ({
            hour,
            leads: created.now.filter((l) => hourOf(l.createdAt) === hour).length,
            ...tally(rows.now.filter((c) => c.hour === hour)),
          }))
        : range.keys.map((date) => ({
            date,
            leads: leadDays.filter((d) => d === date).length,
            ...tally(rows.now.filter((c) => c.day === date)),
          })),
    hours: Array.from({ length: 24 }, (_, hour) => ({ hour, ...tally(rows.now.filter((c) => c.hour === hour)) })).filter((h) => h.calls),
    steps: countSteps(created.now, stepsFor(stages)),
    sources: [...new Set(created.now.map((l) => l.source))]
      .map((source) => {
        const mine = created.now.filter((l) => l.source === source);
        return {
          label: sources.find((s) => s.value === source)?.label || source || "Not said",
          leads: mine.length,
          won: mine.filter((l) => l.dealStatus === "won").length,
        };
      })
      .sort((a, b) => b.leads - a.leads),
    people: people
      .map((p) => {
        const mine = rows.now.filter((c) => String(c.admin) === String(p._id));
        return {
          id: String(p._id),
          name: p.username,
          caller: Boolean(p.telecaller?.enabled),
          ...tally(mine),
          talkSec: sum(mine, (c) => c.seconds),
          won: won.now.filter((l) => String(l.owner) === String(p._id)).length,
        };
      })
      // a telecaller who made no calls is worth seeing; an office login with nothing is not
      .filter((p) => p.caller || p.calls || p.won)
      .sort((a, b) => b.calls - a.calls || b.won - a.won),
  };
};

// GET /crm/dashboard — today at a glance, for the CRM's first page. Their own leads and calls, or
// everyone's for who sees all
const getDashboard = async (req, res) => {
  try {
    const { today } = dayRange(1);
    const tomorrow = new Date(today.getTime() + 24 * 60 * 60 * 1000);
    const month = new Date(`${dayOf(today).slice(0, 7)}-01T00:00:00+05:30`);
    const mine = Lead.visibleTo(req.admin);
    const open = { ...mine, ...Lead.OPEN };
    const calls = { direction: "outbound", startedAt: { $gte: today }, ...(Admin.seesEveryone(req.admin) ? {} : { admin: req.admin.id }) };
    const [stages, newToday, dueToday, late, callsToday, answered, won, widgets] = await Promise.all([
      getStages(),
      Lead.countDocuments({ ...mine, createdAt: { $gte: today } }),
      Lead.countDocuments({ ...open, nextFollowUpAt: { $gte: today, $lt: tomorrow } }),
      Lead.countDocuments({ ...open, nextFollowUpAt: { $ne: null, $lt: today } }),
      CallRecord.countDocuments(calls),
      CallRecord.countDocuments({ ...calls, durationSec: { $gt: 0 } }),
      Lead.find({ ...mine, dealStatus: "won", wonAt: { $gte: month } }).select("proposalValue").lean(),
      layoutOf(req.admin),
    ]);
    const openStages = stages.filter((s) => !["won", "lost"].includes(s.value));
    const counts = await Promise.all(openStages.map((s) => Lead.countDocuments({ ...open, stage: s.value })));
    return ok(res, {
      widgets,
      newToday,
      dueToday,
      late,
      calls: callsToday,
      answered,
      won: won.length,
      wonValue: sum(won, (l) => l.proposalValue || 0),
      stages: openStages.map((s, i) => ({ stage: s.value, place: stages.indexOf(s), label: s.label, n: counts[i] })), // as in stepsFor
    });
  } catch (error) {
    return fail(res, "Failed to load the dashboard", error);
  }
};

const getAnalytics = async (req, res) => {
  try {
    const range = dayRange(req.query.days);
    const everyone = Admin.seesEveryone(req.admin);
    const me = new mongoose.Types.ObjectId(String(req.admin.id)); // aggregate doesn't cast
    const since = { $gte: range.before.from };
    const mine = everyone ? {} : { owner: me };
    // ponytail: the leads of two periods are read into memory; group them in the database
    // once a company adds tens of thousands in 24 weeks
    const [leads, calls, stages, options, late, people] = await Promise.all([
      Lead.find({ ...mine, $or: [{ createdAt: since }, { wonAt: since }] })
        .select("createdAt source owner dealStatus wonAt proposalValue firstContactAt qualifiedAt meetingBookedAt proposalSentAt")
        .lean(),
      CallRecord.aggregate([
        { $match: { direction: "outbound", startedAt: since, ...(everyone ? {} : { admin: me }) } },
        {
          $group: {
            _id: {
              day: { $dateToString: { format: "%Y-%m-%d", date: "$startedAt", timezone: IST_TZ } },
              hour: { $hour: { date: "$startedAt", timezone: IST_TZ } },
              admin: "$admin",
              period: range.periodIn("$startedAt"),
            },
            n: { $sum: 1 },
            // an outgoing call that lasted was answered (CallRecord.callResult)
            answered: { $sum: { $cond: [{ $gt: ["$durationSec", 0] }, 1, 0] } },
            seconds: { $sum: "$durationSec" },
          },
        },
      ]),
      getStages(),
      getLeadOptions(),
      Lead.countDocuments({ ...mine, nextFollowUpAt: { $ne: null, $lt: range.today } }),
      everyone ? Admin.find().select("username telecaller.enabled").lean() : [],
    ]);
    return ok(res, {
      days: range.days,
      everyone,
      late, // follow-ups that were due before today
      ...summarise({ leads, calls: calls.map(({ _id, ...c }) => ({ ..._id, ...c })), stages, sources: options.sources, people, range }),
    });
  } catch (error) {
    return fail(res, "Failed to load the analytics", error);
  }
};

// What a lead adds to a report, each on the day it happened
const COUNTED = { createdAt: "leads", meetingBookedAt: "meetings", proposalSentAt: "proposals", wonAt: "won" };
const NOTHING = { leads: 0, calls: 0, answered: 0, seconds: 0, meetings: 0, proposals: 0, won: 0, wonValue: 0 };
const isEmpty = (row) => Object.keys(NOTHING).every((k) => !row[k]);
const REPORTS = ["month", "day", "person", "source"];
const byMost = (...keys) => (a, b) => keys.reduce((d, k) => d || b[k] - a[k], 0);

// One row for each month, day, person or source. A lead counts for who has it now, a call for who made it.
// calls: grouped rows { day, admin, n, answered, seconds }
const tabulate = ({ by, range, leads, calls, people = [], sources = [] }) => {
  const rows = new Map();
  const row = (key) => {
    if (!rows.has(key)) rows.set(key, { key, ...NOTHING });
    return rows.get(key);
  };
  const known = new Map(people.map((p) => [String(p._id), p]));
  const personKey = (id) => (!id ? "" : known.has(String(id)) ? String(id) : "removed");
  const keyFor = {
    month: (day) => day.slice(0, 7),
    day: (day) => day,
    person: (_day, who) => personKey(who),
    source: (_day, _who, source) => source || "",
  }[by];
  // these have their row even with nothing in it
  ({ month: range.months, day: range.days, person: [...known.keys()] })[by]?.forEach(row);

  for (const l of leads) {
    for (const [field, name] of Object.entries(COUNTED)) {
      const at = l[field] && new Date(l[field]);
      if (!at || at < range.from || at >= range.to || (name === "won" && l.dealStatus !== "won")) continue;
      const r = row(keyFor(dayOf(at), l.owner, l.source));
      r[name] += 1;
      if (name === "won") r.wonValue += l.proposalValue || 0;
    }
  }
  if (by !== "source") {
    for (const c of calls) {
      const r = row(keyFor(c.day, c.admin));
      r.calls += c.n;
      r.answered += c.answered;
      r.seconds += c.seconds;
    }
  }

  const list = [...rows.values()];
  // from the first month with something in it; with nothing at all, -1 leaves the last month
  if (by === "month") return list.slice(list.findIndex((r) => !isEmpty(r)));
  if (by === "source") {
    return list
      .map((r) => ({ ...r, name: sources.find((s) => s.value === r.key)?.label || r.key || "Not said" }))
      .sort(byMost("leads", "won"));
  }
  if (by === "person") {
    return (
      list
        .map((r) => {
          const p = known.get(r.key);
          // calls come from the phone app only, so an account that made some was a telecaller's
          return { ...r, name: p?.username || (r.key ? "Removed user" : "Not assigned"), caller: p ? Admin.isTelecaller(p) : r.calls > 0 };
        })
        // a telecaller with nothing is worth seeing; an office login with nothing is not
        .filter((r) => r.caller || !isEmpty(r))
        .sort(byMost("calls", "leads", "won"))
    );
  }
  return list;
};

const getReport = async (req, res) => {
  try {
    const everyone = Admin.seesEveryone(req.admin);
    const asked = REPORTS.includes(req.query.by) ? req.query.by : "month";
    const by = asked === "person" && !everyone ? "month" : asked;
    const range = monthRange(String(req.query.from || ""), String(req.query.to || ""));
    const people = everyone ? await Admin.find().select("username role telecaller.enabled").sort({ username: 1 }).lean() : [];
    // aggregate doesn't cast, so an ObjectId
    const who = everyone ? people.find((p) => String(p._id) === req.query.person)?._id : new mongoose.Types.ObjectId(String(req.admin.id));
    const within = { $gte: range.from, $lt: range.to };
    // ponytail: a year of leads is read into memory; group them in the database once a
    // company adds tens of thousands a year
    const [leads, calls, stages, options] = await Promise.all([
      Lead.find({ ...(who && { owner: who }), $or: Object.keys(COUNTED).map((field) => ({ [field]: within })) })
        .select(["source", "owner", "dealStatus", "proposalValue", ...Object.keys(COUNTED)])
        .lean(),
      by === "source"
        ? []
        : CallRecord.aggregate([
            { $match: { direction: "outbound", startedAt: within, ...(who && { admin: who }) } },
            {
              $group: {
                _id: { day: { $dateToString: { format: "%Y-%m-%d", date: "$startedAt", timezone: IST_TZ } }, admin: "$admin" },
                n: { $sum: 1 },
                answered: { $sum: { $cond: [{ $gt: ["$durationSec", 0] }, 1, 0] } },
                seconds: { $sum: "$durationSec" },
              },
            },
          ]),
      getStages(),
      getLeadOptions(),
    ]);
    const named = (milestone) => stages.find((s) => s.milestone === milestone)?.label || "";
    return ok(res, {
      by,
      everyone,
      people,
      // what this company calls these stages; "" for one it doesn't have
      steps: { meetings: named("meeting"), proposals: named("proposal") },
      rows: tabulate({ by, range, leads, calls: calls.map(({ _id, ...c }) => ({ ..._id, ...c })), people, sources: options.sources }),
    });
  } catch (error) {
    return fail(res, "Failed to load the report", error);
  }
};

module.exports = { getDashboard, saveWidgets, getAnalytics, getReport, _internals: { summarise, tabulate } };
