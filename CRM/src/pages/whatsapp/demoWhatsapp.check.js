// Run: node src/pages/whatsapp/demoWhatsapp.check.js
import assert from "node:assert";
const kept = {};
globalThis.localStorage = { getItem: (k) => kept[k] ?? null, setItem: (k, v) => (kept[k] = v), removeItem: (k) => delete kept[k] };
const { demoAnswer, joinDemo, setDemoCompany } = await import("./demoWhatsapp.js");

// a real client always gets the server, even in a browser where the demo was shown
assert.strictEqual(demoAnswer("/whatsapp"), undefined);
setDemoCompany(true);
assert.strictEqual(demoAnswer("/team"), undefined, "only WhatsApp");
const { account, accounts } = demoAnswer("/whatsapp");
assert.strictEqual(accounts.length, 2, "filled from the start");
assert.ok(account.ready && /^\+91 5/.test(account.phone), "nobody's number");

// what goes by itself is a template that is there, with all its blanks filled
const { templates } = demoAnswer("/whatsapp/templates");
const welcome = templates.find((t) => t.id === account.welcome.templateId);
assert.deepStrictEqual(welcome.bodyVars, account.welcome.fills.map((f) => f.name));
assert.ok(templates.every((t) => t.status === "APPROVED"));
demoAnswer("/whatsapp/templates", { method: "POST", body: { name: "mine", category: "UTILITY", language: "en", body: "Hi {{1}}" } });
assert.strictEqual(demoAnswer("/whatsapp/templates").templates[0].status, "PENDING", "checked first");

demoAnswer("/whatsapp/messages", { method: "POST", body: { phone: "demo-1", text: "Yes, we do" } });
assert.strictEqual(demoAnswer("/whatsapp/chats").chats[0].text, "Yes, we do");
demoAnswer("/whatsapp/messages", { method: "POST", body: { phone: "98000 00000", templateId: welcome.id, body: { 1: "Ravi", 2: "chairs" } } });
assert.match(demoAnswer("/whatsapp/chats/9800000000").messages[0].text, /Hi Ravi.*chairs/);
assert.strictEqual(demoAnswer("/whatsapp/spend", { params: { month: "2026-11" } }).days.length, 25, "no Sundays");

demoAnswer("/whatsapp/numbers/2/main", { method: "PUT" });
assert.strictEqual(demoAnswer("/whatsapp").account.id, "2");
for (const { id } of accounts) demoAnswer(`/whatsapp/numbers/${id}`, { method: "DELETE" });
assert.strictEqual(demoAnswer("/whatsapp"), undefined, "none left: the first one can be shown joining");
joinDemo();
assert.strictEqual(demoAnswer("/whatsapp").accounts.length, 1);
console.log("demoWhatsapp: ok");
