const mongoose = require("mongoose");
const { companyScoped, crmModel } = require("../utils/tenant");

// A client's own WhatsApp number, joined through Meta's window (controllers/crmWhatsappController.js).
// ponytail: one number for each company; drop the unique index on company when one needs two
const whatsAppAccountSchema = new mongoose.Schema(
  {
    wabaId: { type: String, required: true, unique: true }, // Meta's account; a webhook finds the company by it
    phoneNumberId: { type: String, required: true }, // the number messages go from
    phone: { type: String, default: "" }, // as Meta writes it: "+91 98765 43210"
    tokenEncrypted: { type: String, required: true }, // utils/secretBox.js
    tokenEndsAt: { type: Date, default: null }, // null = doesn't end
    pinEncrypted: { type: String, default: "" }, // the number's two-step PIN, when we set it
    ready: { type: Boolean, default: false }, // webhooks on and the number registered
    problem: { type: String, default: "" }, // what Meta said when it wasn't
    needsPin: { type: Boolean, default: false }, // the number has a two-step PIN only its owner knows
    lost: { type: Boolean, default: false }, // Meta no longer lets us in: join again
    connectedBy: { type: String, default: "" },
    // the message a new lead gets by itself (services/whatsappSend.js)
    welcome: {
      on: { type: Boolean, default: false },
      templateId: { type: String, default: "" },
      sources: { type: [String], default: [] }, // leads from these only
      // each blank of the template: something of the lead, and the words for when it has none
      fills: { type: [{ _id: false, part: String, name: String, from: String, text: String }], default: [] },
      problem: { type: String, default: "" }, // why the last one didn't go
    },
  },
  { timestamps: true },
);
whatsAppAccountSchema.plugin(companyScoped);
whatsAppAccountSchema.index({ company: 1 }, { unique: true, name: "one_per_company" });

module.exports = crmModel("WhatsAppAccount", whatsAppAccountSchema);
