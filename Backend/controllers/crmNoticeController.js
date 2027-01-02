const mongoose = require("mongoose");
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
const upToOf = (req) => (typeof req.body?.upTo === "string" && !Number.isNaN(Date.parse(req.body.upTo)) ? new Date(req.body.upTo) : null);
const readNotices = async (req, res) => {
  try {
    const upTo = upToOf(req);
    if (!upTo) return bad(res, "Say up to when");
    await Notice.updateMany({ to: req.admin.id, readAt: null, createdAt: { $lte: upTo } }, { $set: { readAt: new Date() } });
    return ok(res);
  } catch (error) {
    return fail(res, "Failed to save", error);
  }
};

// PUT /crm/notices/clear { id } the one they opened, or { upTo } all they were shown: off their list for good
const clearNotices = async (req, res) => {
  try {
    const { id } = req.body || {};
    const upTo = upToOf(req);
    const one = typeof id === "string" && mongoose.isValidObjectId(id);
    if (!one && !upTo) return bad(res, "Say which one");
    await Notice.deleteMany({ to: req.admin.id, ...(one ? { _id: id } : { createdAt: { $lte: upTo } }) });
    return ok(res);
  } catch (error) {
    return fail(res, "Failed to clear", error);
  }
};

module.exports = { getNotices, readNotices, clearNotices };
