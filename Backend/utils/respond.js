// Shared response helpers for JSON APIs. Keeps the { success, message, ... }
// shape the rest of the backend already uses, and turns Mongoose validation
// errors into a per-field map so clients can mark the exact bad input.
const { errorDetail } = require("./errors");

const ok = (res, data = {}) => res.json({ success: true, ...data });

const created = (res, data = {}) => res.status(201).json({ success: true, ...data });

const bad = (res, message, fields) =>
  res.status(400).json({ success: false, message, ...(fields ? { fields } : {}) });

const notFound = (res, what = "Resource") =>
  res.status(404).json({ success: false, message: `${what} not found` });

const forbidden = (res, message = "Forbidden") =>
  res.status(403).json({ success: false, message });

// Mongoose ValidationError -> 400 with { fields: { path: message } } and the
// first message as the top-level message. CastError (bad ObjectId etc.) -> 400.
// Anything else is a server fault: logged shape via errorDetail, 500.
const fail = (res, message, error) => {
  if (error?.name === "ValidationError") {
    const entries = Object.entries(error.errors || {}).map(([k, v]) => [k, v.message]);
    const fields = Object.fromEntries(entries);
    return bad(res, entries[0]?.[1] || message, Object.keys(fields).length ? fields : undefined);
  }
  if (error?.name === "CastError") return bad(res, "Invalid value");
  return res.status(500).json({ success: false, message, error: errorDetail(error) });
};

module.exports = { ok, created, bad, notFound, forbidden, fail };
