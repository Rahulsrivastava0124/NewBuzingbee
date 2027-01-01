// What the CRM's bell shows. Two kinds:
//   notices  something that happened, kept for the person it was for (models/Notice.js)
//   waiting  something that is so right now (late follow-ups, a phone that stopped): counted fresh
//            each time, by what the person's role may see, and gone once it is dealt with
const Admin = require("../models/Admin");
const CallTask = require("../models/CallTask");
const Device = require("../models/Device");
const FacebookPage = require("../models/FacebookPage");
const Lead = require("../models/Lead");
const Leave = require("../models/Leave");
const Notice = require("../models/Notice");
const WhatsAppAccount = require("../models/WhatsAppAccount");
const WhatsAppMessage = require("../models/WhatsAppMessage");
const { notifyAdmin } = require("./pushService");
const { currentCompany, isHomeId } = require("../utils/tenant");

const DAY = 86400000;
const PHONE_SILENT_MS = 2 * 60 * 60 * 1000; // the Phones page's "Offline"
const SHOWN = 30;
const IST_MS = 330 * 60 * 1000;

// Tell one person: under the bell, and on their phone if the app is on it. Never throws and is not
// waited for: what it tells about has already happened.
// payload: { title, body, data: { type, leadId } }
const tell = (adminId, { title, body = "", data = {} }) => {
  if (!adminId) return;
  const keep = async () => {
    if (isHomeId(currentCompany())) return; // BuzingBee's own telecallers have the app only
    await Notice.create({ to: adminId, type: data.type || "", title, body, lead: data.leadId || null });
  };
  keep().catch((error) => console.warn("[notices] not kept:", error.message));
  notifyAdmin(adminId, { title, body, data }).catch(() => {});
};

// Who runs the CRM: the owner, and whoever's role sees every lead and gives them out
const managers = async () => {
  const people = await Admin.find().select(Admin.CRM_FIELDS).populate(Admin.ROLE_FIELDS).lean();
  return people.filter((p) => ["everyone.read", "assign.update"].every((k) => Admin.accessFor(p)[k])).map((p) => String(p._id));
};
// except: someone already told about it in other words. Never throws
const tellManagers = async (payload, except) => {
  try {
    for (const id of await managers()) if (id !== String(except || "")) tell(id, payload);
  } catch (error) {
    console.warn("[notices] managers not told:", error.message);
  }
};
// A lead that came by itself. from: "the website", "Meta"
const tellNewLead = (lead, from) => {
  const body = `${lead.businessName} (${lead.leadId})`;
  const data = { type: "lead", leadId: lead._id };
  tell(lead.owner, { title: "New lead assigned", body, data });
  return tellManagers({ title: `New lead from ${from}`, body, data }, lead.owner);
};

const many = (n, one, more) => `${n} ${n === 1 ? one : more}`;
const shortDay = (date) => new Date(date).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" });
const endOfDay = (now) => new Date((Math.floor((now.getTime() + IST_MS) / DAY) + 1) * DAY - IST_MS - 1);

// [{ key, text, to }], the most pressing first. Each is asked for only when their role has it
const waitingFor = async (admin, now = new Date()) => {
  const may = (p) => Admin.can(admin, p);
  const everyone = may("everyone.read");
  const lines = await Promise.all([
    admin.isOwner && ["trial", "active", "due"].includes(admin.companyState) && admin.companyEndsAt && new Date(admin.companyEndsAt) - now < 7 * DAY
      ? { key: "plan", text: `Your plan ${new Date(admin.companyEndsAt) < now ? "ended" : "ends"} on ${shortDay(admin.companyEndsAt)}`, to: "/dashboard/plan" }
      : null,
    may("whatsapp.update") &&
      WhatsAppAccount.find({ $or: [{ lost: true }, { ready: false }, { problem: { $ne: "" } }] }).select("phone").lean().then((list) =>
        list.length && { key: "whatsapp", text: list.length === 1 ? `WhatsApp number ${list[0].phone} needs attention` : `${list.length} WhatsApp numbers need attention`, to: "/dashboard/whatsapp?tab=number" }),
    may("leadAds.update") &&
      FacebookPage.find({ $or: [{ lost: true }, { problem: { $ne: "" } }] }).select("name").lean().then((list) =>
        list.length && { key: "leadAds", text: `Meta leads have stopped from ${list.length === 1 ? list[0].name || "a Page" : `${list.length} Pages`}`, to: "/dashboard/lead-ads" }),
    may("leads.read") &&
      Lead.countDocuments({ ...Lead.workedBy(admin.id), nextFollowUpAt: { $ne: null, $lte: endOfDay(now) } }).then((n) =>
        n && { key: "followUps", text: `${many(n, "follow-up", "follow-ups")} to do today`, to: `/dashboard/crm/leads?stage=all&view=today${everyone ? `&owner=${admin.id}` : ""}` }),
    everyone && may("assign.update") &&
      Lead.countDocuments({ owner: null, dealStatus: "open" }).then((n) =>
        n && { key: "unassigned", text: `${many(n, "lead is", "leads are")} not given to anyone`, to: "/dashboard/crm/leads?stage=all&owner=none" }),
    may("messages.read") &&
      // after a day Meta doesn't let an answer go in our own words
      WhatsAppMessage.aggregate([
        { $match: { phone: { $ne: "" }, at: { $gte: new Date(now - DAY) } } },
        { $sort: { at: 1, _id: 1 } },
        { $group: { _id: "$phone", direction: { $last: "$direction" } } },
        { $match: { direction: "in" } },
        { $count: "n" },
      ]).then(([row]) => row && { key: "chats", text: `${many(row.n, "customer is", "customers are")} waiting for an answer on WhatsApp`, to: "/dashboard/whatsapp?tab=messages" }),
    may("leaves.update") &&
      Leave.find({ status: "pending", admin: { $ne: admin.id } }).sort({ date: 1 }).limit(5).populate("admin", "username").lean().then((list) =>
        list.filter((l) => l.admin).map((l) => ({ key: `leave:${l._id}`, text: `${l.admin.username} asks for leave on ${shortDay(l.date)}`, to: `/dashboard/crm/telecallers/${l.admin._id}` }))),
    may("devices.read") &&
      Device.countDocuments({ revokedAt: null, lastHeartbeatAt: { $ne: null, $lt: new Date(now - PHONE_SILENT_MS) } }).then((n) =>
        n && { key: "phones", text: `${many(n, "phone has", "phones have")} gone offline`, to: "/dashboard/crm/devices" }),
  ]);
  return lines.flat().filter(Boolean);
};

// Their latest, newest first. One about a lead they can't open any more (given to someone else,
// deleted) is left out, and so is a call that is already made
const noticesFor = async (admin) => {
  const list = await Notice.find({ to: admin.id }).sort({ createdAt: -1, _id: -1 }).limit(SHOWN).lean();
  const ids = list.map((n) => n.lead).filter(Boolean);
  const open = new Set(ids.length ? (await Lead.distinct("_id", { _id: { $in: ids }, ...Lead.visibleTo(admin) })).map(String) : []);
  const calls = new Set(list.some((n) => n.type === "task") ? (await CallTask.distinct("lead", { assignee: admin.id, status: { $in: CallTask.OPEN } })).map(String) : []);
  return list
    .filter((n) => (!n.lead || open.has(String(n.lead))) && (n.type !== "task" || calls.has(String(n.lead))))
    .map((n) => ({ id: String(n._id), type: n.type, title: n.title, body: n.body, lead: n.lead ? String(n.lead) : "", at: n.createdAt, read: Boolean(n.readAt) }));
};

module.exports = { tell, tellNewLead, shortDay, waitingFor, noticesFor };
