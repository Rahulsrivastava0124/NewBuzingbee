// GET /crm/analytics?days=7|30|84 — how leads and calls are going, for the CRM's Analytics page.
// "All leads" sees the whole company and who did what; everyone else their own numbers.
const mongoose = require("mongoose");
const Admin = require("../models/Admin");
const CallRecord = require("../models/CallRecord");
const Lead = require("../models/Lead");
const { getLeadOptions, getStages } = require("../services/leadOptions");
const { IST_TZ, dayOf, dayRange } = require("../utils/days");
const { ok, fail } = require("../utils/respond");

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
  return steps.map(({ reached, ...s }, i) => ({ ...s, n: levels.filter((level) => level >= i).length }));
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
    daily: range.keys.map((date) => ({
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

module.exports = { getAnalytics, _internals: { summarise } };
