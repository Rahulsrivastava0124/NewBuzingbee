const mongoose = require("mongoose");
const { companyScoped, crmModel } = require("../utils/tenant");

// A client's own WhatsApp number, joined through Meta's window (controllers/crmWhatsappController.js).
// A client can have more than one. New chats, campaigns and the automatic message go from the main one.
const whatsAppAccountSchema = new mongoose.Schema(
  {
    wabaId: { type: String, required: true }, // Meta's account; a webhook finds the company by it. Can hold several numbers
    phoneNumberId: { type: String, required: true }, // the number messages go from
    main: { type: Boolean, default: false }, // chosen by them; until then it is the first one joined (mainAccount)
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
    // the message a lead gets by itself when its follow-up is due
    followUp: {
      on: { type: Boolean, default: false },
      since: { type: Date, default: null }, // turned on then: nothing due before it
      templateId: { type: String, default: "" },
      fills: { type: [{ _id: false, part: String, name: String, from: String, text: String }], default: [] },
      problem: { type: String, default: "" },
    },
  },
  { timestamps: true },
);
whatsAppAccountSchema.plugin(companyScoped);
whatsAppAccountSchema.index({ wabaId: 1, phoneNumberId: 1 }, { unique: true });
whatsAppAccountSchema.statics.mainAccount = function mainAccount() {
  return this.findOne().sort({ main: -1, createdAt: 1 });
};

module.exports = crmModel("WhatsAppAccount", whatsAppAccountSchema);
