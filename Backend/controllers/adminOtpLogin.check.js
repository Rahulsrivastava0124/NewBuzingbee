// Run: node controllers/adminOtpLogin.check.js  (no database or network needed)
// Admin sign-in with a WhatsApp code: the code goes to the number saved on the
// account using the login_otp template, a right code signs in (super admin too),
// wrong codes are counted, and unknown numbers or a refused send are said plainly.
process.env.AUTHKEY_API_KEY = "test-key";
const assert = require("assert");
const Admin = require("../models/Admin");
const OtpCode = require("../models/OtpCode");
const Company = require("../models/Company");
const mailService = require("../services/mailService");
const mails = [];
mailService.sendMail = async (msg) => mails.push(msg);
const {
  sendLoginOtp,
  verifyLoginOtp,
  sendEmailLoginOtp,
  verifyEmailLoginOtp,
} = require("./adminOtpLoginController");
const { hashCode } = require("../utils/whatsappOtp");

const fakeRes = () => {
  const res = { statusCode: 200 };
  res.status = (c) => ((res.statusCode = c), res);
  res.json = (b) => ((res.body = b), res);
  return res;
};
const fakeReq = (body) => ({ body, method: "POST", originalUrl: "/api/admin/login/otp", headers: {}, ip: "127.0.0.1" });

const superAdmin = new Admin({
  username: "team",
  email: "team@buzingbee.com",
  role: "super",
  phone: "+91 95079 81942",
});
const other = new Admin({ username: "a", email: "a@x.com", role: "admin", phone: "" });
Admin.find = async () => [superAdmin, other];
Admin.prototype.save = async function () {};

let codes = [];
OtpCode.findOne = () => ({ sort: async () => codes[codes.length - 1] || null });
OtpCode.deleteMany = async () => (codes = []);
OtpCode.findOneAndUpdate = async () => {
  const record = codes[codes.length - 1];
  if (record.attempts >= 5) return null;
  record.attempts += 1;
  return record;
};
OtpCode.create = async (doc) => {
  const row = { ...doc, attempts: 0, createdAt: new Date(Date.now() - 120000), save: async () => {} };
  codes.push(row);
  return row;
};

const sent = [];
// the shape authkey.io's log shows for WhatsApp sends
const OK_REPLY = '{"success":{"whatsapp":true},"message":{"whatsapp":"Submitted Successfully"}}';
let providerReply = OK_REPLY;
global.fetch = async (url) => {
  sent.push(new URL(url).searchParams);
  return { ok: true, text: async () => providerReply };
};

(async () => {
  // Unknown number: told so, nothing sent
  let res = fakeRes();
  await sendLoginOtp(fakeReq({ phone: "9876543210" }), res);
  assert.strictEqual(res.statusCode, 404);
  assert.match(res.body.message, /No account uses \+91 ••••••3210/);
  assert.strictEqual(sent.length, 0);

  // authkey.io refuses: its own message is shown, no code is stored
  providerReply = '{"success":{"whatsapp":false},"message":{"whatsapp":"Invalid template id"}}';
  res = fakeRes();
  await sendLoginOtp(fakeReq({ phone: "9507981942" }), res);
  assert.strictEqual(res.statusCode, 502);
  assert.match(res.body.message, /Invalid template id/);
  assert.strictEqual(codes.length, 0);
  sent.length = 0;
  providerReply = OK_REPLY;

  // Super admin's number (typed differently): code sent with login_otp template
  res = fakeRes();
  await sendLoginOtp(fakeReq({ phone: "09507981942" }), res);
  assert.strictEqual(res.statusCode, 200);
  assert.strictEqual(res.body.provider, "Submitted Successfully");
  assert.match(res.body.message, /••••••1942/);
  assert.strictEqual(sent.length, 1);
  assert.strictEqual(sent[0].get("wid"), "60080");
  assert.strictEqual(sent[0].get("mobile"), "9507981942");
  const code = sent[0].get("1");
  assert.strictEqual(codes[0].codeHash, hashCode("admin-login:9507981942", code));

  // Wrong code is counted and rejected
  res = fakeRes();
  const wrong = code === "000000" ? "111111" : "000000";
  await verifyLoginOtp(fakeReq({ phone: "9507981942", code: wrong }), res);
  assert.strictEqual(res.statusCode, 400);
  assert.strictEqual(codes[0].attempts, 1);

  // Right code on the wrong portal is refused
  res = fakeRes();
  await verifyLoginOtp(fakeReq({ phone: "9507981942", code, portal: "team" }), res);
  assert.strictEqual(res.statusCode, 403);

  // The field app is for telecallers only, even for the super admin
  await OtpCode.create({ phone: "admin-login:9507981942", codeHash: hashCode("admin-login:9507981942", code), expiresAt: new Date(Date.now() + 60000) });
  res = fakeRes();
  await verifyLoginOtp(fakeReq({ phone: "9507981942", code, portal: "app" }), res);
  assert.strictEqual(res.statusCode, 403);
  assert.match(res.body.message, /Only telecallers/);

  // Right code on the super portal signs in
  codes = [];
  await OtpCode.create({ phone: "admin-login:9507981942", codeHash: hashCode("admin-login:9507981942", code), expiresAt: new Date(Date.now() + 60000) });
  res = fakeRes();
  await verifyLoginOtp(fakeReq({ phone: "+919507981942", code, portal: "super" }), res);
  assert.strictEqual(res.statusCode, 200, JSON.stringify(res.body));
  assert.ok(res.body.token);
  assert.strictEqual(res.body.data.role, "super");
  assert.strictEqual(codes.length, 0, "code is single-use");

  // One number on an admin and a telecaller account: each place signs in its own account
  const boss = new Admin({ username: "boss", email: "boss@x.com", role: "admin", phone: "9000000001", showCrm: true });
  const caller = new Admin({ username: "caller", email: "caller@x.com", role: "team", phone: "+91 90000 00001", showCrm: true, telecaller: { enabled: true } });
  const caller2 = new Admin({ username: "caller2", email: "c2@x.com", role: "team", phone: "9000000001", showCrm: true, telecaller: { enabled: true } });
  const boss2 = new Admin({ username: "boss2", email: "b2@x.com", role: "admin", phone: "9000000001" });
  const signIn = async (accounts, portal, sendPortal = portal) => {
    Admin.find = async () => accounts;
    codes = [];
    const step = fakeRes();
    await sendLoginOtp(fakeReq({ phone: "9000000001", portal: sendPortal }), step);
    if (step.statusCode !== 200) return step;
    const done = fakeRes();
    await verifyLoginOtp(fakeReq({ phone: "9000000001", code: sent.at(-1).get("1"), portal }), done);
    return done;
  };
  for (const pair of [[boss, caller], [caller, boss]]) {
    for (const [portal, who] of [["admin", "boss"], [undefined, "boss"], ["app", "caller"]]) {
      res = await signIn(pair, portal);
      assert.strictEqual(res.body.data?.username, who, `${portal}: ${JSON.stringify(res.body)}`);
    }
  }
  // an app that does not send its portal with the first step yet
  res = await signIn([boss, boss2, caller], "app", undefined);
  assert.strictEqual(res.body.data?.username, "caller");
  // no account fits the portal: refused with the right address, not signed in
  res = await signIn([boss, caller], "super");
  assert.strictEqual(res.statusCode, 403);
  assert.ok(!res.body.token);
  // The CRM takes clients' people only. One person may have a login at BuzingBee and one
  // in a client company: the CRM never offers BuzingBee's, by WhatsApp or by email, and never asks
  // to choose between accounts it would refuse
  const inCrm = (username, role, more) => new Admin({ username, email: `${username}@x.com`, role, phone: "9000000001", company: "6b354f36187e626ffd77868c", ...more });
  const owner = inCrm("owner", "admin", { isOwner: true });
  const crmCaller = inCrm("crmcaller", "team", { telecaller: { enabled: true } });
  Company.findById = () => ({ lean: async () => ({ name: "Client" }) });
  assert.strictEqual((await signIn([boss, owner], "crm")).body.data?.username, "owner");
  // a client's telecaller has the website as well as the app
  for (const portal of ["crm", "app"]) assert.strictEqual((await signIn([boss, crmCaller], portal)).body.data?.username, "crmcaller");
  // the same person as both, in one company: the bigger login on the website, the calls in the app
  assert.strictEqual((await signIn([crmCaller, owner], "crm")).body.data?.username, "owner");
  assert.strictEqual((await signIn([crmCaller, owner], "app")).body.data?.username, "crmcaller");
  for (const [accounts, portal, status, says] of [
    [[caller], "crm", 404, /No CRM account uses/],
    [[crmCaller], "team", 403, /\/\/crm\./],
    [[boss], "crm", 404, /No CRM account uses/],
    [[boss, crmCaller], "super", 403, /admin/],
  ]) {
    res = await signIn(accounts, portal);
    assert.deepStrictEqual([res.statusCode, res.body.choose], [status, undefined], `${portal}: ${JSON.stringify(res.body)}`);
    assert.match(res.body.message, says);
  }
  Admin.findOne = async () => boss;
  codes = [];
  res = fakeRes();
  await sendEmailLoginOtp(fakeReq({ email: "boss@x.com", portal: "crm" }), res);
  assert.deepStrictEqual([res.statusCode, mails.length], [404, 0]);

  // BuzingBee's own telecallers use the app only: refused on every web portal before a code goes out, by
  // WhatsApp and by email, and again at the last step
  for (const portal of ["team", "admin"]) {
    const before = sent.length;
    res = await signIn([caller], portal);
    assert.strictEqual(res.statusCode, 403);
    assert.match(res.body.message, /BuzingBee app only/);
    assert.strictEqual(sent.length, before);
    res = await signIn([caller], portal, undefined);
    assert.strictEqual(res.statusCode, 403);
    assert.ok(!res.body.token);
  }
  assert.strictEqual((await signIn([caller], "app")).statusCode, 200);
  Admin.findOne = async () => caller;
  codes = [];
  res = fakeRes();
  await sendEmailLoginOtp(fakeReq({ email: "caller@x.com", portal: "team" }), res);
  assert.strictEqual(res.statusCode, 403);
  assert.strictEqual(mails.length, 0);
  // an admin who also takes calls keeps the panel, and gets the app too
  const both = new Admin({ username: "both", email: "both@x.com", role: "admin", phone: "9000000001", telecaller: { enabled: true } });
  for (const portal of ["admin", "app"]) assert.strictEqual((await signIn([both], portal)).statusCode, 200);

  // two people really share the number: never guess
  assert.strictEqual((await signIn([boss, boss2], "admin")).statusCode, 409);
  assert.strictEqual((await signIn([boss, boss2], undefined)).statusCode, 409);
  assert.strictEqual((await signIn([caller, caller2], "app")).statusCode, 409);

  // The app also takes a telecaller's calling number (the work SIM)...
  const work = { enabled: true, callingNumber: "+91 90000 00001" };
  const simCaller = new Admin({ username: "sim", email: "sim@x.com", role: "team", phone: "9000000002", showCrm: true, telecaller: work });
  assert.strictEqual((await signIn([simCaller], "app")).body.data?.username, "sim");
  // ...also when it is an office account's own number, which still opens the panel as before
  assert.strictEqual((await signIn([boss, simCaller], "app")).body.data?.username, "sim");
  assert.strictEqual((await signIn([boss, simCaller], "admin")).body.data?.username, "boss");
  // a telecaller's own number wins over someone else's calling number
  assert.strictEqual((await signIn([simCaller, caller], "app")).body.data?.username, "caller");
  // never on the web, never into an admin account, never when two telecallers have the SIM
  assert.strictEqual((await signIn([simCaller], "team")).statusCode, 404);
  const simAdmin = new Admin({ username: "sa", email: "sa@x.com", role: "admin", phone: "9000000003", telecaller: work });
  assert.strictEqual((await signIn([simAdmin], "app")).statusCode, 404);
  const simCaller2 = new Admin({ username: "sim2", email: "s2@x.com", role: "team", phone: "", showCrm: true, telecaller: work });
  assert.strictEqual((await signIn([simCaller, simCaller2], "app")).statusCode, 409);
  // someone no longer a telecaller can't use it
  const left = new Admin({ username: "left", email: "l@x.com", role: "team", phone: "", showCrm: true, telecaller: { ...work, enabled: false } });
  res = await signIn([left], "app");
  assert.strictEqual(res.statusCode, 404);
  assert.match(res.body.message, /No telecaller uses/);

  // Bad input
  res = fakeRes();
  await sendLoginOtp(fakeReq({ phone: "12345" }), res);
  assert.strictEqual(res.statusCode, 400);

  // Email code: unknown address is told so and gets no mail
  codes = [];
  Admin.findOne = async ({ email }) => [superAdmin, other].find((a) => a.email === email) || null;
  res = fakeRes();
  await sendEmailLoginOtp(fakeReq({ email: "nobody@x.com" }), res);
  assert.strictEqual(res.statusCode, 404);
  assert.strictEqual(mails.length, 0);

  // Super admin's address (any case): code emailed, then signs in on the super portal
  res = fakeRes();
  await sendEmailLoginOtp(fakeReq({ email: " Team@BuzingBee.com " }), res);
  assert.strictEqual(res.statusCode, 200);
  assert.strictEqual(mails.length, 1);
  assert.strictEqual(mails[0].to, "team@buzingbee.com");
  const mailCode = mails[0].subject.match(/[0-9]{6}/)[0];
  assert.strictEqual(codes[0].codeHash, hashCode("admin-email-login:team@buzingbee.com", mailCode));

  res = fakeRes();
  await verifyEmailLoginOtp(fakeReq({ email: "team@buzingbee.com", code: mailCode === "000000" ? "111111" : "000000" }), res);
  assert.strictEqual(res.statusCode, 400);

  res = fakeRes();
  await verifyEmailLoginOtp(fakeReq({ email: "team@buzingbee.com", code: mailCode, portal: "super" }), res);
  assert.strictEqual(res.statusCode, 200, JSON.stringify(res.body));
  assert.strictEqual(res.body.data.role, "super");
  assert.strictEqual(codes.length, 0, "email code is single-use");

  res = fakeRes();
  await sendEmailLoginOtp(fakeReq({ email: "not-an-email" }), res);
  assert.strictEqual(res.statusCode, 400);

  console.log("admin OTP login: all checks passed");
  process.exit(0);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
