const mongoose = require("mongoose");
const Service = require("../models/Service");
const { errorDetail } = require("../utils/errors");
const { BILLING } = require("../utils/billingCycle");

const fail = (res, message, error, code = 500) =>
  res.status(code).json({ success: false, message, error: errorDetail(error) });

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Cleans the fields a service may have; returns { data } or { error }
const read = (body, creating) => {
  const data = {};
  for (const k of ["name", "description", "sac", "unit"]) {
    if (body[k] !== undefined) data[k] = String(body[k] ?? "").trim();
  }
  if (body.rate !== undefined) data.rate = Number(body.rate);
  if (body.active !== undefined) data.active = body.active === true;
  if (body.billing !== undefined) {
    if (!BILLING.includes(body.billing)) return { error: "Billing is one-time, monthly or yearly" };
    data.billing = body.billing;
  }

  if ((creating || data.name !== undefined) && !data.name) return { error: "Service name is required" };
  if (data.name && data.name.length > 120) return { error: "Service name is too long" };
  if (data.description && data.description.length > 500) return { error: "Description is too long" };
  if (data.unit && data.unit.length > 40) return { error: "Unit is too long" };
  if (data.rate !== undefined && (!Number.isFinite(data.rate) || data.rate < 0)) {
    return { error: "Rate should be a number, 0 or more" };
  }
  if (data.sac && !/^\d{4,8}$/.test(data.sac)) return { error: "SAC code should be 4 to 8 digits" };
  return { data };
};

// Everyone with bill access reads the list (for invoices); ?all=1 adds inactive ones
const getServices = async (req, res) => {
  try {
    const filter = req.query.all === "1" ? {} : { active: true };
    const services = await Service.find(filter).sort({ active: -1, name: 1 });
    return res.json({ success: true, services });
  } catch (error) {
    return fail(res, "Failed to load services", error);
  }
};

const duplicate = (name, exceptId) =>
  Service.findOne({
    name: new RegExp(`^${escapeRegex(name)}$`, "i"),
    ...(exceptId ? { _id: { $ne: exceptId } } : {}),
  });

const createService = async (req, res) => {
  try {
    const { data, error } = read(req.body, true);
    if (error) return res.status(400).json({ success: false, message: error });
    if (await duplicate(data.name)) {
      return res.status(400).json({ success: false, message: `"${data.name}" is already in the list` });
    }
    const service = await Service.create({ ...data, createdBy: req.admin.id });
    return res.status(201).json({ success: true, service });
  } catch (error) {
    return fail(res, "Failed to add service", error);
  }
};

const notFound = (res) => res.status(404).json({ success: false, message: "Service not found" });

const updateService = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return notFound(res);
    const { data, error } = read(req.body, false);
    if (error) return res.status(400).json({ success: false, message: error });
    if (data.name && (await duplicate(data.name, req.params.id))) {
      return res.status(400).json({ success: false, message: `"${data.name}" is already in the list` });
    }
    const service = await Service.findByIdAndUpdate(req.params.id, data, { returnDocument: "after", runValidators: true });
    if (!service) return res.status(404).json({ success: false, message: "Service not found" });
    return res.json({ success: true, service });
  } catch (error) {
    return fail(res, "Failed to save service", error);
  }
};

// Invoices keep their own copy of the line text and rate, so removing is safe
const deleteService = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return notFound(res);
    const service = await Service.findByIdAndDelete(req.params.id);
    if (!service) return res.status(404).json({ success: false, message: "Service not found" });
    return res.json({ success: true });
  } catch (error) {
    return fail(res, "Failed to delete service", error);
  }
};

module.exports = { getServices, createService, updateService, deleteService };
