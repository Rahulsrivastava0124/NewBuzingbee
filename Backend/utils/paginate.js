// Keyset (cursor) pagination on _id, newest first. Stable under inserts and
// avoids slow .skip() on large collections. The cursor is the last _id of the
// previous page, base64-encoded so it is opaque to clients.
const mongoose = require("mongoose");

const DEFAULT_LIMIT = 50;
const MAX_LIMIT = 100;

const decodeCursor = (value) => {
  try {
    const id = Buffer.from(String(value), "base64").toString("utf8");
    return mongoose.isValidObjectId(id) ? id : null;
  } catch {
    return null;
  }
};

const encodeCursor = (id) => Buffer.from(String(id)).toString("base64");

const clampLimit = (value) => {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) return DEFAULT_LIMIT;
  return Math.min(Math.floor(n), MAX_LIMIT);
};

// pageByIdDesc(Model, filter, { cursor, limit, decorate })
//   filter   : a plain Mongo query object (already scoped by the caller)
//   decorate : optional (query) => query, for .populate/.select/.slice
// Returns { items, nextCursor } where nextCursor is null on the last page.
const pageByIdDesc = async (Model, filter = {}, { cursor, limit, decorate } = {}) => {
  const cap = clampLimit(limit);
  const q = { ...filter };
  const after = cursor ? decodeCursor(cursor) : null;
  if (after) q._id = { ...(q._id || {}), $lt: after };

  let query = Model.find(q).sort({ _id: -1 }).limit(cap + 1);
  if (typeof decorate === "function") query = decorate(query);
  const rows = await query;

  const hasMore = rows.length > cap;
  const items = hasMore ? rows.slice(0, cap) : rows;
  const nextCursor = hasMore ? encodeCursor(items[items.length - 1]._id) : null;
  return { items, nextCursor };
};

module.exports = { pageByIdDesc, encodeCursor, decodeCursor, clampLimit, DEFAULT_LIMIT, MAX_LIMIT };
