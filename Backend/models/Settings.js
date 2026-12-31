const mongoose = require("mongoose");
const { sharedModel } = require("../utils/tenant");
const { WHATSAPP_KEYS } = require("../utils/whatsappOtp");

const optionSchema = new mongoose.Schema(
  {
    value: { type: String, required: true },
    label: { type: String, required: true, trim: true },
    // per-list extras (see services/leadOptions.js)
    milestone: String, // stages
    group: String, // call outcomes: connected / not-connected
    color: String,
    action: String,
    archived: Boolean, // call outcomes, products, fields
    required: Boolean, // fields, builtins
    removed: Boolean, // builtins
    type: String, // fields
    options: { type: [String], default: undefined },
    people: { type: [String], default: undefined }, // products: who gets their leads
  },
  { _id: false },
);

// Single document (key: "main") holding company details, SMTP settings and CRM lists.
const settingsSchema = new mongoose.Schema(
  {
    key: { type: String, default: "main", unique: true },
    company: {
      name: { type: String, trim: true, default: "" },
      legalName: { type: String, trim: true, default: "" },
      email: { type: String, trim: true, lowercase: true, default: "" },
      phone: { type: String, trim: true, default: "" },
      website: { type: String, trim: true, default: "" },
      address: { type: String, trim: true, default: "" },
      city: { type: String, trim: true, default: "" },
      state: { type: String, trim: true, default: "" },
      postalCode: { type: String, trim: true, default: "" },
      country: { type: String, trim: true, default: "India" },
      gstin: { type: String, trim: true, uppercase: true, default: "" },
      pan: { type: String, trim: true, uppercase: true, default: "" },
      logoUrl: { type: String, trim: true, default: "" },
      // Payment details printed on invoices
      bankAccountName: { type: String, trim: true, default: "" },
      bankName: { type: String, trim: true, default: "" },
      bankAccountNumber: { type: String, trim: true, default: "" },
      bankIfsc: { type: String, trim: true, uppercase: true, default: "" },
      upiId: { type: String, trim: true, lowercase: true, default: "" },
      invoiceFooter: { type: String, default: "" },
    },
    smtp: {
      host: { type: String, trim: true, default: "" },
      port: { type: Number, default: undefined },
      secure: { type: Boolean, default: undefined },
      user: { type: String, trim: true, default: "" },
      // AES-256-GCM payload (iv.tag.data); never returned by the API
      passEncrypted: { type: String, default: "", select: false },
      from: { type: String, trim: true, default: "" },
    },
    // WhatsApp messages (utils/whatsappOtp.js WHATSAPP_MESSAGES): enabled null = on;
    // wid "" = the environment's or built-in template; sender = the WhatsApp number that
    // template belongs to on authkey.io, kept as a note (their API takes only the WID)
    whatsapp: Object.fromEntries(
      WHATSAPP_KEYS.map((key) => [
        key,
        {
          enabled: { type: Boolean, default: null },
          wid: { type: String, trim: true, default: "" },
          sender: { type: String, trim: true, default: "" },
        },
      ]),
    ),
    // The dashboard of everyone who did not arrange their own; unset: every widget
    dashboard: { type: [String], default: undefined },
    // CRM master lists for the lead dropdowns (services/leadOptions.js); the lead
    // stores `value`, the dropdown shows `label`. Unset until first saved.
    leadOptions: {
      sources: { type: [optionSchema], default: undefined },
      industries: { type: [optionSchema], default: undefined },
      lostReasons: { type: [optionSchema], default: undefined },
      stages: { type: [optionSchema], default: undefined },
      callOutcomes: { type: [optionSchema], default: undefined },
      products: { type: [optionSchema], default: undefined },
      fields: { type: [optionSchema], default: undefined },
      builtins: { type: [optionSchema], default: undefined },
    },
  },
  { timestamps: true },
);

module.exports = sharedModel("Settings", settingsSchema);
