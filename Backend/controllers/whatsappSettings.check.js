// Checks the WhatsApp on/off switches and WID overrides (Settings > WhatsApp) without a database.
const assert = require("assert");

process.env.AUTHKEY_API_KEY = "test-key";
process.env.AUTHKEY_OVERDUE_WID = "60001";
delete process.env.AUTHKEY_INVOICE_WID;

const wa = require("../utils/whatsappOtp");
const Settings = require("../models/Settings");

// one in-memory settings document
const doc = new Settings({ key: "main" });
doc.save = async () => doc;
Settings.findOne = () => ({ select: async () => doc });

// no real storage, accounts or authkey.io: record what would be uploaded and sent
const storage = require("../services/storageService");
const uploads = [];
storage.uploadSharedFile = async (buffer, folder, name) => {
  uploads.push({ buffer, folder, name });
  return "https://files.example.com/test_invoice.pdf";
};
const Admin = require("../models/Admin");
Admin.findById = () => ({ select: () => ({ lean: async () => ({ username: "Rahul", phone: "+91 95079 81942" }) }) });
const sent = [];
global.fetch = async (url, options = {}) => {
  sent.push({ url: String(url), body: options.body });
  return { ok: true, status: 200, text: async () => '{"Message":"Submitted Successfully","LogID":"abc123"}' };
};

const settings = require("./settingsController");

const res = () => {
  const r = { code: 200 };
  r.status = (c) => ((r.code = c), r);
  r.json = (b) => ((r.body = b), r);
  return r;
};
const put = async (body) => {
  const r = res();
  await settings.updateWhatsApp({ body, admin: { role: "super" } }, r);
  return r;
};

(async () => {
  // defaults: environment, then built-in
  assert.strictEqual(wa.widFor("overdue"), "60001");
  assert.strictEqual(wa.widFor("receipt"), "57429");
  assert.strictEqual(wa.widFor("invoice"), "", "no invoice template by default");
  assert.strictEqual(wa.isOtpEnabled("loginOtp"), true);

  // change a WID
  let r = await put({ overdue: { wid: "57645" } });
  assert.strictEqual(r.code, 200);
  assert.strictEqual(wa.widFor("overdue"), "57645");
  const overdue = r.body.messages.find((m) => m.key === "overdue");
  assert.deepStrictEqual(
    { enabled: overdue.enabled, wid: overdue.wid, defaultWid: overdue.defaultWid, activeWid: overdue.activeWid },
    { enabled: true, wid: "57645", defaultWid: "60001", activeWid: "57645" },
  );

  // switch off: nothing is sent, and OTP sign-in reports itself unavailable
  r = await put({ overdue: { enabled: false }, loginOtp: { enabled: false } });
  assert.strictEqual(r.code, 200);
  assert.strictEqual(wa.widFor("overdue"), "");
  assert.strictEqual(wa.isOtpEnabled("loginOtp"), false);
  assert.strictEqual(wa.isOtpEnabled("enquiryOtp"), true, "other messages untouched");

  // the reminder job skips while off
  const { runOverdueReminders } = require("../services/overdueReminders");
  assert.deepStrictEqual(await runOverdueReminders(new Date()), { skipped: "not set up" });

  // back on, and clearing the WID falls back to the default
  r = await put({ overdue: { enabled: true, wid: "" }, loginOtp: { enabled: true } });
  assert.strictEqual(wa.widFor("overdue"), "60001");
  assert.strictEqual(wa.isOtpEnabled("loginOtp"), true);

  // the template's number is kept with it, tidied up, and leaves the WID alone
  const senderOf = (res_) => res_.body.messages.find((m) => m.key === "loginOtp").sender;
  assert.strictEqual(senderOf(await put({ loginOtp: { sender: "+91 85858 91883" } })), "918585891883");
  assert.strictEqual(senderOf(await put({ loginOtp: { sender: "8585891883" } })), "918585891883");
  assert.strictEqual(senderOf(await put({ loginOtp: { sender: "15558952001" } })), "15558952001", "not only Indian numbers");
  assert.strictEqual((await put({ loginOtp: { sender: "12345" } })).code, 400);
  assert.strictEqual((await put({ loginOtp: { sender: "call 8585891883" } })).code, 400);
  assert.strictEqual(senderOf(await put({ loginOtp: { enabled: true } })), "15558952001", "refused input changed nothing");
  assert.strictEqual(senderOf(await put({ loginOtp: { sender: "" } })), "");
  assert.strictEqual(wa.isOtpEnabled("loginOtp"), true);

  // bad input is refused and changes nothing
  assert.strictEqual((await put({ overdue: { wid: "abc" } })).code, 400);
  assert.strictEqual((await put({ nope: { enabled: true } })).code, 400);
  assert.strictEqual((await put({ receipt: { enabled: "yes" } })).code, 400);
  assert.strictEqual(wa.widFor("overdue"), "60001");

  // boot: saved values load into the sender
  doc.set("whatsapp.receipt.wid", "58888");
  wa.applyWhatsAppOverrides({});
  await settings.loadWhatsAppSettings();
  assert.strictEqual(wa.widFor("receipt"), "58888");

  // test send: sample values to the admin's own number, with the saved or typed WID
  const test = async (body) => {
    const r = res();
    await settings.testWhatsApp({ body, admin: { id: "S1", role: "super" } }, r);
    return r;
  };
  r = await test({ key: "overdue" });
  assert.strictEqual(r.code, 200, JSON.stringify(r.body));
  assert.deepStrictEqual([r.body.wid, r.body.phone, r.body.logId], ["60001", "••••••1942", "abc123"]);
  let url = new URL(sent.at(-1).url);
  assert.strictEqual(url.searchParams.get("mobile"), "9507981942");
  assert.strictEqual(url.searchParams.get("wid"), "60001");
  assert.strictEqual(url.searchParams.get("1"), "Rahul");
  assert.strictEqual(url.searchParams.get("2"), "TEST-001");

  // a typed (unsaved) WID and another number; works while the message is off
  await put({ leadAlert: { enabled: false } });
  r = await test({ key: "leadAlert", wid: "55999", phone: "9876543210" });
  assert.strictEqual(r.code, 200);
  url = new URL(sent.at(-1).url);
  assert.deepStrictEqual([url.searchParams.get("wid"), url.searchParams.get("mobile")], ["55999", "9876543210"]);

  // invoice templates carry a sample PDF, uploaded once
  r = await test({ key: "receipt" });
  assert.strictEqual(r.code, 200);
  r = await test({ key: "receipt" });
  assert.strictEqual(uploads.length, 1, "sample PDF uploaded once");
  assert.ok(uploads[0].buffer.toString("latin1").startsWith("%PDF-1.4"));
  const doc2 = JSON.parse(sent.at(-1).body);
  assert.deepStrictEqual(doc2.headerValues, { headerFileName: "test_invoice.pdf", headerData: "https://files.example.com/test_invoice.pdf" });
  assert.deepStrictEqual(doc2.bodyValues, { 1: "Rahul", 2: "₹1", 3: "TEST-001" });

  // refused: no template, bad number, unknown message
  const before = sent.length;
  assert.strictEqual((await test({ key: "invoice" })).code, 400, "invoice has no WID");
  assert.strictEqual((await test({ key: "overdue", phone: "12345" })).code, 400);
  assert.strictEqual((await test({ key: "nope" })).code, 400);
  assert.strictEqual(sent.length, before, "nothing sent when refused");

  console.log("whatsapp settings: all checks passed");
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
