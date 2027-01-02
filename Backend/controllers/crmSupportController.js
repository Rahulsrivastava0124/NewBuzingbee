// POST /crm/support { topic, message } — a client's person asks BuzingBee for help. It is kept with the
// website's own support requests, so the panel's Enquiries page (Support) and its bell show it.
const Admin = require("../models/Admin");
const Enquiry = require("../models/Enquiry");
const { ok, bad, fail } = require("../utils/respond");
const { readText } = require("../utils/validate");

const askSupport = async (req, res) => {
  try {
    const topic = readText(req.body, "topic", { max: 60, required: true, label: "Topic" });
    const message = readText(req.body, "message", { max: 3000, required: true, label: "Message" });
    if (topic.error || message.error) return bad(res, topic.error || message.error);
    const me = await Admin.findById(req.admin.id).select("username email phone").lean();
    await Enquiry.create({
      name: `${me.username} (${req.admin.companyName})`,
      email: me.email,
      phone: me.phone || "",
      service: "support",
      source: "crm",
      message: `${topic.value}\n\n${message.value}`,
    });
    return ok(res, {});
  } catch (error) {
    return fail(res, "Could not send it. Please try again, or call us", error);
  }
};

module.exports = { askSupport };
