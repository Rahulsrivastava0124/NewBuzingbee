const Notice = require("../models/Notice");
const { noticesFor, waitingFor } = require("../services/notices");
const { ok, bad, fail } = require("../utils/respond");

// GET /crm/notices — the bell of whoever asks: everyone has one, each with their own
const getNotices = async (req, res) => {
  try {
    const [notices, waiting] = await Promise.all([noticesFor(req.admin), waitingFor(req.admin)]);
    return ok(res, { notices, waiting });
  } catch (error) {
    return fail(res, "Failed to load the notifications", error);
  }
};

// PUT /crm/notices/read { upTo } — seen, as far as the newest one they were shown
const readNotices = async (req, res) => {
  try {
    const upTo = new Date(req.body?.upTo);
    if (typeof req.body?.upTo !== "string" || Number.isNaN(upTo.getTime())) return bad(res, "Say up to when");
    await Notice.updateMany({ to: req.admin.id, readAt: null, createdAt: { $lte: upTo } }, { $set: { readAt: new Date() } });
    return ok(res);
  } catch (error) {
    return fail(res, "Failed to save", error);
  }
};

module.exports = { getNotices, readNotices };
