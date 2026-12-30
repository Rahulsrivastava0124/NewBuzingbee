const { errorDetail } = require("../utils/errors");
const Analytics = require("../models/Analytics");
const Enquiry = require("../models/Enquiry");
const Lead = require("../models/Lead");
const { SERVICE_LABELS } = require("../services/leadAlert");
const { DAY_MS, IST_TZ, dayOf, dayRange } = require("../utils/days");
const { siteFilter } = require("../utils/site");
const { readText } = require("../utils/validate");

const normalizeDevice = (device = "") => {
  const d = String(device).toLowerCase();
  if (["mobile", "tablet", "desktop"].includes(d)) return d;
  return "other";
};

const getClientIP = (req) => {
  return (
    req.headers["x-forwarded-for"]?.split(",")[0].trim() ||
    req.headers["x-real-ip"] ||
    req.connection.remoteAddress ||
    req.socket.remoteAddress ||
    req.ip ||
    "unknown"
  );
};

const parseDateInput = (value) => {
  if (!value) return null;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
};

const trackAnalyticsEvent = async (req, res) => {
  try {
    const input = {
      page: readText(req.body, "page", { max: 300, required: true }),
      website: readText(req.body, "website", { max: 100, required: true }),
      device: readText(req.body, "device", { max: 20 }),
      location: readText(req.body, "location", { max: 100 }),
    };
    const problem = Object.values(input).find((f) => f.error);
    if (problem) {
      return res.status(400).json({ success: false, message: problem.error });
    }
    const page = input.page.value;
    const website = input.website.value;
    const device = input.device.value;
    const location = input.location.value;

    // Get client IP address
    const ipAddress = getClientIP(req);

    // Check if this IP already visited this page in the last hour
    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
    const existingVisit = await Analytics.findOne({
      website,
      page,
      ipAddress,
      eventDate: { $gte: oneHourAgo },
    });

    // If IP already visited in last hour, don't count again
    if (existingVisit) {
      return res.status(200).json({
        success: true,
        message: "Visit already tracked for this IP",
        tracked: false,
      });
    }

    // Create new analytics event
    const event = await Analytics.create({
      page,
      website,
      device: normalizeDevice(device),
      location: location || "",
      ipAddress,
      eventDate: new Date(),
    });

    return res.status(201).json({
      success: true,
      message: "Analytics event tracked",
      tracked: true,
      event,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to track analytics event",
      error: errorDetail(error),
    });
  }
};

// GET /analytics/summary?website=&days=7|30|84 — the Analytics page: visitors, what they
// opened, what they asked for, and how many became clients
const getAnalyticsSummary = async (req, res) => {
  try {
    const range = dayRange(req.query.days);
    const website = String(req.query.website || "buzingbee").toLowerCase();
    const seen = { website, eventDate: { $gte: range.from } };
    // One address is one visitor, however many pages it opened (per day in the day chart)
    const visitors = (match, id) =>
      Analytics.aggregate([
        { $match: match },
        { $group: { _id: { id, ip: "$ipAddress" }, views: { $sum: 1 } } },
        { $group: { _id: "$_id.id", visitors: { $sum: 1 }, views: { $sum: "$views" } } },
      ]);
    const top = (field) =>
      Analytics.aggregate([
        { $match: seen },
        { $group: { _id: field, views: { $sum: 1 } } },
        { $sort: { views: -1, _id: 1 } },
        { $limit: 8 },
      ]);
    const [[now], [before], days, pages, devices, enquiries] = await Promise.all([
      visitors(seen, null),
      visitors({ website, eventDate: { $gte: range.before.from, $lte: range.before.to } }, null),
      visitors(seen, { $dateToString: { format: "%Y-%m-%d", date: "$eventDate", timezone: IST_TZ } }),
      top("$page"),
      top("$device"),
      Enquiry.find({ $and: [siteFilter(website), { createdAt: { $gte: range.before.from } }] }).select("createdAt service").lean(),
    ]);
    const asked = { now: [], before: [] };
    for (const e of enquiries) asked[range.periodOf(e.createdAt)]?.push(e);
    const won = async (list) => new Set((await Lead.distinct("enquiry", { enquiry: { $in: list.map((e) => e._id) }, dealStatus: "won" })).map(String));
    const [wonNow, wonBefore] = await Promise.all([won(asked.now), won(asked.before)]);

    const services = {};
    for (const e of asked.now) {
      const label = SERVICE_LABELS[e.service] || e.service || "Not said";
      services[label] = (services[label] || 0) + 1;
    }
    const askedDays = asked.now.map((e) => dayOf(e.createdAt));
    const wonDays = asked.now.filter((e) => wonNow.has(String(e._id))).map((e) => dayOf(e.createdAt)); // by the day they asked
    const on = (list, date) => list.filter((x) => x === date).length;
    const totals = (v, list, clients) => ({ visitors: v?.visitors || 0, views: v?.views || 0, enquiries: list.length, clients });
    return res.status(200).json({
      success: true,
      days: range.days,
      now: totals(now, asked.now, wonNow.size),
      before: totals(before, asked.before, wonBefore.size),
      daily: range.keys.map((date) => {
        const d = days.find((x) => x._id === date);
        return { date, visitors: d?.visitors || 0, views: d?.views || 0, enquiries: on(askedDays, date), clients: on(wonDays, date) };
      }),
      pages: pages.map((p) => ({ label: p._id, n: p.views })),
      devices: devices.map((d) => ({ label: d._id, n: d.views })),
      services: Object.entries(services).map(([label, n]) => ({ label, n })).sort((a, b) => b.n - a.n),
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Failed to load the analytics", error: errorDetail(error) });
  }
};

const getAnalyticsOverview = async (req, res) => {
  try {
    const { website, page, device, days = 7 } = req.query;

    const daysCount = Math.max(1, Math.min(60, Number(days) || 7));
    const start = new Date(dayRange().today.getTime() - (daysCount - 1) * DAY_MS);

    const match = { eventDate: { $gte: start } };
    if (website) match.website = String(website).toLowerCase();
    if (page) match.page = page;
    if (device) match.device = normalizeDevice(device);

    const [totalViews, topPages, deviceStats, rawDaily] = await Promise.all([
      Analytics.countDocuments(match),
      Analytics.aggregate([
        { $match: match },
        { $group: { _id: "$page", views: { $sum: 1 } } },
        { $sort: { views: -1 } },
        { $limit: 5 },
      ]),
      Analytics.aggregate([
        { $match: match },
        { $group: { _id: "$device", views: { $sum: 1 } } },
      ]),
      Analytics.aggregate([
        { $match: match },
        {
          $group: {
            _id: {
              $dateToString: { format: "%Y-%m-%d", date: "$eventDate", timezone: IST_TZ },
            },
            views: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),
    ]);

    const dailyMap = new Map(rawDaily.map((d) => [d._id, d.views]));
    const dailyViews = [];

    for (let i = 0; i < daysCount; i += 1) {
      const key = dayOf(start.getTime() + i * DAY_MS);
      dailyViews.push({
        date: key,
        views: dailyMap.get(key) || 0,
      });
    }

    return res.status(200).json({
      success: true,
      totalViews,
      dailyViews,
      topPages: topPages.map((p) => ({ page: p._id, views: p.views })),
      devices: deviceStats.map((d) => ({ device: d._id, views: d.views })),
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to fetch analytics overview",
      error: errorDetail(error),
    });
  }
};

const getHourlyAnalytics = async (req, res) => {
  try {
    const { website, hours = 24, startDate, endDate } = req.query;

    const customStartDate = parseDateInput(startDate);
    const customEndDate = parseDateInput(endDate);
    const hasCustomRange = Boolean(customStartDate && customEndDate);

    if ((startDate || endDate) && !hasCustomRange) {
      return res.status(400).json({
        success: false,
        message: "Invalid startDate or endDate",
      });
    }

    let start;
    let end;
    let hoursCount;

    if (hasCustomRange) {
      if (customStartDate >= customEndDate) {
        return res.status(400).json({
          success: false,
          message: "startDate must be earlier than endDate",
        });
      }

      const maxRangeMs = 90 * 24 * 60 * 60 * 1000;
      if (customEndDate.getTime() - customStartDate.getTime() > maxRangeMs) {
        return res.status(400).json({
          success: false,
          message: "Custom range cannot exceed 90 days",
        });
      }

      start = new Date(customStartDate);
      start.setMinutes(0, 0, 0);

      end = new Date(customEndDate);
      end.setMinutes(59, 59, 999);

      hoursCount =
        Math.floor((end.getTime() - start.getTime()) / (60 * 60 * 1000)) + 1;
    } else {
      hoursCount = Math.max(1, Math.min(168, Number(hours) || 24));
      start = new Date();
      start.setMinutes(0, 0, 0);
      start.setHours(start.getHours() - (hoursCount - 1));

      end = new Date(start);
      end.setHours(start.getHours() + hoursCount - 1);
      end.setMinutes(59, 59, 999);
    }

    const match = {
      eventDate: {
        $gte: start,
        $lte: end,
      },
    };
    if (website) match.website = String(website).toLowerCase();

    const [totalViews, rawHourly, deviceStats, topPages] = await Promise.all([
      Analytics.countDocuments(match),
      Analytics.aggregate([
        { $match: match },
        {
          $group: {
            _id: {
              $dateToString: { format: "%Y-%m-%d-%H", date: "$eventDate" },
            },
            views: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      Analytics.aggregate([
        { $match: match },
        { $group: { _id: "$device", views: { $sum: 1 } } },
      ]),
      Analytics.aggregate([
        { $match: match },
        { $group: { _id: "$page", views: { $sum: 1 } } },
        { $sort: { views: -1 } },
        { $limit: 5 },
      ]),
    ]);

    const hourlyMap = new Map(rawHourly.map((h) => [h._id, h.views]));
    const hourlyViews = [];

    for (let i = 0; i < hoursCount; i += 1) {
      const hour = new Date(start);
      hour.setHours(start.getHours() + i);
      const key = hour.toISOString().slice(0, 13).replace("T", "-");
      const hourDisplay = hour.getHours().toString().padStart(2, "0") + ":00";
      hourlyViews.push({
        hour: hourDisplay,
        time: hour.toISOString(),
        label: hourDisplay,
        views: hourlyMap.get(key) || 0,
      });
    }

    return res.status(200).json({
      success: true,
      totalViews,
      hourlyViews,
      topPages: topPages.map((p) => ({ page: p._id, views: p.views })),
      devices: deviceStats.map((d) => ({ device: d._id, views: d.views })),
      range: {
        start: start.toISOString(),
        end: end.toISOString(),
        isCustom: hasCustomRange,
      },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to fetch hourly analytics",
      error: errorDetail(error),
    });
  }
};

const getDetailedAnalytics = async (req, res) => {
  try {
    const {
      website,
      page,
      device,
      days = 7,
      limit = 100,
      skip = 0,
    } = req.query;

    const daysCount = Math.max(1, Math.min(60, Number(days) || 7));
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    start.setDate(start.getDate() - (daysCount - 1));

    const match = { eventDate: { $gte: start } };
    if (website) match.website = String(website).toLowerCase();
    if (page) match.page = page;
    if (device) match.device = normalizeDevice(device);

    const [records, totalCount] = await Promise.all([
      Analytics.find(match)
        .sort({ eventDate: -1 })
        .limit(Number(limit))
        .skip(Number(skip))
        .select("website page device ipAddress location eventDate createdAt")
        .lean(),
      Analytics.countDocuments(match),
    ]);

    return res.status(200).json({
      success: true,
      data: records,
      total: totalCount,
      page: Math.floor(Number(skip) / Number(limit)) + 1,
      limit: Number(limit),
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to fetch detailed analytics",
      error: errorDetail(error),
    });
  }
};

module.exports = {
  trackAnalyticsEvent,
  getAnalyticsSummary,
  getAnalyticsOverview,
  getHourlyAnalytics,
  getDetailedAnalytics,
};
