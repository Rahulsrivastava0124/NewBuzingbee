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

  console.log("whatsapp settings: all checks passed");
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
