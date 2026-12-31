// Keeps every company's data apart, in one place.
//
// The signed-in user's company is held for the length of the request
// (AsyncLocalStorage; set by protectAdmin). The `companyScoped` plugin adds it to
// every query and every new document of the CRM models, so no controller has to
// remember to. A query made with no company set FAILS; it never runs unfiltered.
const { AsyncLocalStorage } = require("node:async_hooks");
const mongoose = require("mongoose");
const { apart, crmDb } = require("./databases");

// BuzingBee's own back office (AdminPanel). It is no client: the CRM app, the client list and the
// bills never include it. The id is fixed, so records from before companies existed (they have no
// `company`) count as BuzingBee's without touching the database.
const HOME_ID = new mongoose.Types.ObjectId("62757a696e67626565000001");
const ALL = Symbol("every company");
const storage = new AsyncLocalStorage();

const isHomeId = (id) => !id || String(id) === String(HOME_ID);

// Mongoose queries only run when awaited, which would be after the company is gone
// again: a query returned from `fn` is started inside.
const run = (value, fn) =>
  storage.run(value, () => {
    const out = fn();
    return typeof out?.exec === "function" ? out.exec() : out;
  });

// Everything `fn` does (and awaits) is for this one company
const inCompany = (id, fn) => run(isHomeId(id) ? HOME_ID : new mongoose.Types.ObjectId(String(id)), fn);
// Only for sign-in, BuzingBee's list of companies and background jobs: `fn` sees every client
// (and BuzingBee's own people too, while everything is in one database)
const acrossCompanies = (fn) => run(ALL, fn);
// For looking an account up when nobody knows yet whose it is: BuzingBee's own people, then the
// clients'. A list is both together, anything else the first one found.
const inEither = async (fn) => {
  if (!apart) return acrossCompanies(fn);
  const own = await inCompany(HOME_ID, fn);
  if (Array.isArray(own)) return [...own, ...(await acrossCompanies(fn))];
  return own || acrossCompanies(fn);
};

const scope = (what) => {
  const value = storage.getStore();
  if (!value) throw new Error(`No company set for ${what}`);
  return value;
};
const currentCompany = () => {
  const value = scope("this step");
  if (value === ALL) throw new Error("This step needs one company, not all of them");
  return value;
};
// "lead" -> this company's own counter / settings key. BuzingBee keeps the plain key it always had.
const companyKey = (name) => {
  const id = currentCompany();
  return isHomeId(id) ? name : `${id}:${name}`;
};
// Records without a company are BuzingBee's (see HOME_ID)
const filterFor = (id) => ({ company: isHomeId(id) ? { $in: [HOME_ID, null] } : id });

const QUERIES = [
  "find", "findOne", "findOneAndUpdate", "findOneAndReplace", "findOneAndDelete", "countDocuments",
  "distinct", "updateOne", "updateMany", "replaceOne", "deleteOne", "deleteMany",
];
// These reach other collections, or skip the filter
const OUTSIDE = ["$lookup", "$graphLookup", "$unionWith", "$out", "$merge"];

// Which database a model is in (utils/databases.js).
// crmModel: the CRM's only. sharedModel: in both, each side its own records. Which one is used
// goes by whose request it is: a client's (or acrossCompanies) the CRM's, anyone else BuzingBee's.
const crmModel = (name, schema) => (apart ? crmDb : mongoose).model(name, schema);
const sharedModel = (name, schema) => {
  const own = mongoose.model(name, schema);
  if (!apart) return own;
  const crm = crmDb.model(name, schema);
  const now = () => (isHomeId(storage.getStore()) ? own : crm);
  return new Proxy(function shared() {}, {
    get: (_, key) => {
      const model = now();
      return typeof model[key] === "function" ? model[key].bind(model) : model[key];
    },
    set: (_, key, value) => Boolean((own[key] = crm[key] = value)) || true,
    construct: (_, args) => new (now())(...args),
  });
};

const companyScoped = (schema) => {
  schema.add({ company: { type: mongoose.Schema.Types.ObjectId, ref: "Company", index: true } });

  schema.pre(QUERIES, { query: true, document: false }, function () {
    const id = scope(`${this.model.modelName}.${this.op}`);
    const update = this.getUpdate?.();
    if (update && ("company" in update || (update.$set && "company" in update.$set))) {
      throw new Error("A record can't be moved to another company");
    }
    if (id === ALL) return;
    this.and([filterFor(id)]);
    if (this.getOptions().upsert) this.setUpdate({ ...update, $setOnInsert: { ...update?.$setOnInsert, company: id } });
  });

  schema.pre("aggregate", function () {
    const id = scope(`${this.model().modelName}.aggregate`);
    if (id === ALL) return;
    const text = JSON.stringify(this.pipeline());
    const bad = OUTSIDE.find((stage) => text.includes(`"${stage}"`));
    if (bad) throw new Error(`${bad} would read other companies' data`);
    this.pipeline().unshift({ $match: filterFor(id) });
  });

  // No filter can be added to these
  for (const name of ["estimatedDocumentCount", "insertMany"]) {
    schema.pre(name, function () {
      throw new Error(`${name} is not separated by company; use countDocuments / create`);
    });
  }

  schema.pre("save", function () {
    const id = scope(`saving a ${this.constructor.modelName}`);
    if (id === ALL) {
      if (this.isNew && !this.company) throw new Error("Say which company this record belongs to");
      return;
    }
    if (this.company ? String(this.company) !== String(id) : !this.isNew && !isHomeId(id)) {
      throw new Error("This record belongs to another company");
    }
    this.company = id;
  });
};

// Express: a file upload finishes in the parser's own events, where the company is lost.
// Wrap the parser so what comes after it still knows the company.
const keepCompany = (middleware) => (req, res, next) => middleware(req, res, AsyncLocalStorage.bind(next));

module.exports = { HOME_ID, isHomeId, inCompany, acrossCompanies, inEither, crmModel, sharedModel, currentCompany, companyKey, companyScoped, keepCompany };
