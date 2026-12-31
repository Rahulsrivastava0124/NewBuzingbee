// Two databases, one server. MONGO_URI is BuzingBee's own: the website, finance and its office.
// CRM_MONGO_URI is the CRM's: every client with its people, leads, calls, settings and bills.
// Without CRM_MONGO_URI both are in the first one, as they were before.
const mongoose = require("mongoose");

const apart = Boolean(process.env.CRM_MONGO_URI);
// An address without a database's name opens an empty one called "test", and the CRM looks as if
// every client were gone. Then it is this one
const CRM_DB = "buzingbee_crm";
const crmName = (uri) => (/^mongodb(\+srv)?:\/\/[^/]+\/[^?]/.test(uri) ? {} : { dbName: CRM_DB });
const crmDb = apart ? mongoose.createConnection() : mongoose.connection;

const connect = async (options = {}) => {
  // a script that loads .env after the models would quietly write clients' data to BuzingBee's
  if (process.env.CRM_MONGO_URI && !apart) throw new Error("Load .env before anything that uses utils/databases.js");
  await Promise.all([
    mongoose.connect(process.env.MONGO_URI || "mongodb://localhost:27017/adminbuzingbee", options),
    apart && crmDb.openUri(process.env.CRM_MONGO_URI, { ...options, ...crmName(process.env.CRM_MONGO_URI) }),
  ]);
};
// closes every connection, the CRM's too
const disconnect = () => mongoose.disconnect();

module.exports = { apart, crmDb, crmName, connect, disconnect };
