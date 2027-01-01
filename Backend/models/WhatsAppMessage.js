const mongoose = require("mongoose");
const { companyScoped, crmModel } = require("../utils/tenant");

const STATUSES = ["sent", "delivered", "read", "failed"];

// What went out from a client's number, and what came back. Meta keeps no history to ask for
// later, so a customer's reply is saved the moment it arrives.
const whatsAppMessageSchema = new mongoose.Schema(
  {
    wamid: { type: String, required: true }, // Meta's id
    direction: { type: String, enum: ["in", "out"], required: true },
    phone: { type: String, default: "" }, // the customer's, with 91; Meta's id for someone who hides it
    name: { type: String, default: "" }, // the customer's WhatsApp name
    number: { type: String, default: "" }, // which of the client's numbers (WhatsAppAccount.phoneNumberId)
    text: { type: String, default: "" },
    template: { type: String, default: "" },
    options: { type: [String], default: undefined }, // the buttons under a message of our own
    // a photo or file in a chat: Meta's id for it, and where our copy is (services/whatsappSend.js)
    file: { mediaId: String, mime: String, name: String, key: String },
    status: { type: String, enum: ["", ...STATUSES], default: "" }, // of one we sent
    error: { type: String, default: "" },
    byName: { type: String, default: "" }, // who sent it
    auto: { type: Boolean, default: false }, // went by itself to a new lead: once for each number
    follow: { type: Boolean, default: false }, // sent because a follow-up was due
    campaign: { type: mongoose.Schema.Types.ObjectId, ref: "WhatsAppCampaign", default: null }, // it was an offer
    answer: { type: String, enum: ["", "reply", "stop"], default: "" }, // what they wrote back to that offer
    word: { type: String, enum: ["", "stop", "start"], default: "" }, // an incoming one that says only this (services/whatsappOffers.js)
    chargedAt: { type: Date }, // when Meta charged it; not there for a free one
    cost: { type: Number }, // rupees with GST (services/whatsappWallet.js); null when it was charged but we have no rate
    at: { type: Date, required: true },
  },
  { timestamps: true },
);
whatsAppMessageSchema.plugin(companyScoped);
whatsAppMessageSchema.index({ company: 1, wamid: 1 }, { unique: true }); // Meta repeats webhooks
whatsAppMessageSchema.index({ company: 1, at: -1 });
whatsAppMessageSchema.index({ company: 1, phone: 1 });
whatsAppMessageSchema.index({ company: 1, chargedAt: 1 }, { partialFilterExpression: { chargedAt: { $type: "date" } } });
whatsAppMessageSchema.index({ campaign: 1 }, { partialFilterExpression: { campaign: { $type: "objectId" } } });
whatsAppMessageSchema.index({ company: 1, word: 1 }, { partialFilterExpression: { word: { $in: ["stop", "start"] } } });

module.exports = crmModel("WhatsAppMessage", whatsAppMessageSchema);
module.exports.STATUSES = STATUSES;
