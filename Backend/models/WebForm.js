const mongoose = require("mongoose");
const { companyScoped, crmModel } = require("../utils/tenant");

// A way for leads to come in by themselves: a form on their website, or an API their tools send to
// (services/webForms.js). Both ask the same kind of fields
const webFormSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true }, // in its address; anyone who has it can send a lead
    kind: { type: String, enum: ["form", "api"], default: "form" },
    source: { type: String, default: "website" }, // the lead source its leads get
    industry: { type: String, default: "", maxlength: 60 },
    name: { type: String, required: true, trim: true, maxlength: 60 }, // for them only
    title: { type: String, default: "", maxlength: 80 },
    button: { type: String, default: "Send", maxlength: 30 },
    thanks: { type: String, default: "Thank you. We will call you soon.", maxlength: 200 },
    color: { type: String, default: "#f5a623" },
    description: { type: String, default: "", maxlength: 300 },
    // what is asked, in this order. ref: name, phone, email, service, message, custom.<lead field> or q_<their own>
    fields: { type: [{ _id: false, ref: String, label: String, required: Boolean, type: { type: String }, options: { type: [String], default: undefined } }], default: [] },
    on: { type: Boolean, default: true },
    received: { type: Number, default: 0 },
    lastAt: { type: Date, default: null },
    example: { type: Boolean, default: undefined }, // made for the demo (services/demoData.js)
  },
  { timestamps: true },
);
webFormSchema.plugin(companyScoped);

module.exports = crmModel("WebForm", webFormSchema);
