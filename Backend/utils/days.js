// Days as India counts them, whatever clock the server runs on
const IST_MS = 330 * 60 * 1000; // UTC+5:30, no DST
const DAY_MS = 86400000;
const RANGES = [1, 7, 30, 84]; // what the analytics pages offer: today, 7 days, 30 days, 12 weeks

const dayOf = (date) => new Date(new Date(date).getTime() + IST_MS).toISOString().slice(0, 10);
const hourOf = (date) => new Date(new Date(date).getTime() + IST_MS).getUTCHours();

// The last `days` days up to this moment, and the same stretch just before them (up to the
// same time of day, so a half-finished today is not compared with a whole day)
const dayRange = (input, now = new Date()) => {
  const days = RANGES.includes(Number(input)) ? Number(input) : 30;
  const today = new Date(Math.floor((now.getTime() + IST_MS) / DAY_MS) * DAY_MS - IST_MS);
  const from = new Date(today.getTime() - (days - 1) * DAY_MS);
  const back = (d) => new Date(d.getTime() - days * DAY_MS);
  const before = { from: back(from), to: back(now) };
  return {
    days,
    today,
    hour: hourOf(now),
    from,
    before,
    keys: Array.from({ length: days }, (_, i) => dayOf(from.getTime() + i * DAY_MS)),
    // "now", "before", or null for a date in neither
    periodOf: (d) => {
      const t = d && new Date(d);
      if (!t || t > now) return null;
      if (t >= from) return "now";
      return t >= before.from && t <= before.to ? "before" : null;
    },
    // the same for a field in an aggregate that is matched from before.from on
    periodIn: (field) => ({ $cond: [{ $gte: [field, from] }, "now", { $cond: [{ $lte: [field, before.to] }, "before", null] }] }),
  };
};

// Whole months, first and last as "2026-12", at most 12 of them and never past this one.
// What makes no sense becomes the 12 months up to `last`.
const MONTH = /^20\d\d-(0[1-9]|1[0-2])$/;
const monthRange = (first, last, now = new Date()) => {
  const today = dayOf(now);
  const startOf = (month, add = 0) => new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5)) - 1 + add, 1) - IST_MS);
  const monthAfter = (month, add) => dayOf(startOf(month, add)).slice(0, 7);
  const end = MONTH.test(last) && last <= today.slice(0, 7) ? last : today.slice(0, 7);
  const oldest = monthAfter(end, -11);
  const start = MONTH.test(first) && first > oldest && first <= end ? first : oldest;
  const range = { from: startOf(start), to: startOf(end, 1), months: [], days: [] }; // `to` itself is outside
  for (let m = start; m <= end; m = monthAfter(m, 1)) range.months.push(m);
  for (let t = range.from.getTime(); t < range.to && dayOf(t) <= today; t += DAY_MS) range.days.push(dayOf(t));
  return range;
};

module.exports = { DAY_MS, IST_TZ: "+05:30", dayOf, hourOf, dayRange, monthRange };
