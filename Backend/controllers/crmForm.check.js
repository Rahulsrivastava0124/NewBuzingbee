// A website form: what can be set up, what is shown, what a visitor may send. Run: node controllers/crmForm.check.js
const assert = require("node:assert");
const { readForm, resolve, formHtml, readEntry } = require("../services/webForms");

const options = {
  products: [{ value: "web", label: "Website" }, { value: "old", label: "Old", archived: true }],
  fields: [
    { value: "city", label: "City", type: "dropdown", options: ["Ranchi", "Dhanbad"] },
    { value: "staff", label: "Staff", type: "number", options: [] },
    { value: "gone", label: "Gone", type: "text", archived: true },
  ],
};
assert.strictEqual(readForm({ name: " " }).fields.name, "Give the form a name");
const { value } = readForm(
  {
    name: "Home page",
    color: "red;}",
    fields: [
      { ref: "custom.city", label: "Your city", required: true },
      { ref: "name", label: "Full name" },
      { ref: "custom.gone", label: "Gone" },
      { ref: "salary", label: "Salary" },
      { ref: "q_a1", label: "Best time", type: "select", options: ["Morning", "Evening", "Morning"] },
      { ref: "custom.staff", label: "Staff" },
      { ref: "q_b2", label: "Email", type: "email" },
      { ref: "message", label: "Ready questions are gone" },
    ],
  },
  options,
);
assert.deepStrictEqual(value.fields.map((f) => f.ref), ["phone", "custom.city", "name", "q_a1", "custom.staff", "q_b2"], "their order; what a lead can't be without is there");
assert.strictEqual(value.fields[2].required, true, "the name is always needed");
assert.deepStrictEqual(value.fields[3].options, ["Morning", "Evening"]);
const typed = (options) => readForm({ name: "x", fields: [{ ref: "q_1", label: "Pick", type: "select", options }] }, {}).value.fields.at(-1).options;
assert.deepStrictEqual(typed(["web , ads ,  graphics", "Rs 10,000,web"]), ["web", "ads", "graphics", "Rs 10,000"]);
assert.strictEqual(resolve({ fields: [{ ref: "q_1", label: "Pick", type: "select", options: ["web, ads"] }] }, {}).at(-1).options.length, 2);
assert.strictEqual(value.color, "#f5a623", "nothing of theirs goes into the style");
assert.ok(readForm({ name: "x", fields: [{ ref: "q_1", label: "Pick", type: "select", options: ["One"] }] }, options).fields["fields.0.choices"]);
// all that is wrong comes at once, each in its place
const wrong = readForm({ name: "", source: "", title: " ", fields: [{ ref: "name", label: "Name" }, { ref: "q_1", label: "" }, { ref: "q_2", label: "name" }] }, options).fields;
assert.deepStrictEqual(Object.keys(wrong), ["name", "source", "title", "fields.1", "fields.2"]);
assert.ok(readForm({ kind: "api", name: "x", title: "" }, options).value, "an API has no heading");

const fields = resolve(value, options);
assert.strictEqual(resolve(value, { fields: [] }).length, 4, "what is gone from lead settings leaves the form");

const html = formHtml({ title: "<script>", description: "<img>", button: "<b>", color: "#000000" }, [{ ref: "q_1", label: '"><i>', type: "select", options: [{ value: '"><u>', label: "</select>x" }] }], {}, "<s>");
assert.ok(!/<script|<img|<b>|<i>|<u>|<s>|<\/select>x/.test(html), "all that is written is escaped");

// the browser itself stops a number that can't be one
const ten = new RegExp(`^(?:${formHtml({}, fields).match(/pattern="([^"]+)"/)[1]})$`, "v");
assert.deepStrictEqual(["+91 98765 43210", "(0651) 222-3344", "12345", "abcdefghijk"].map((n) => ten.test(n)), [true, true, false, false]);

const sent = { name: "Asha", phone: "+91 90000 00000", "custom.city": "Ranchi", "custom.staff": "12", q_a1: "Evening" };
const read = (more) => readEntry(fields, options.fields, { ...sent, ...more });
assert.deepStrictEqual([read().error, read().custom], [undefined, { city: "Ranchi", staff: 12 }]);
assert.match(read({ phone: "12345" }).error, /10 digit/);
assert.match(read({ name: ["x"] }).error, /Full name/);
assert.match(read({ "custom.city": "" }).error, /Your city/);
assert.match(read({ q_a1: "Night" }).error, /Best time/);
assert.match(read({ "custom.staff": "many" }).error, /number/);
assert.match(read({ q_b2: "nope" }).error, /Email/);

// an API sends the same fields by their names
assert.deepStrictEqual(fields.map((f) => f.param), ["phone", "city", "name", "best_time", "staff", "email"]);
const api = readEntry(fields, options.fields, { name: "Asha", phone: 9000000000, city: "ranchi", best_time: "evening", email: "a@b.in" });
assert.deepStrictEqual([api.error, api.custom.city, api.values.q_a1, api.values.q_b2], [undefined, "Ranchi", "Evening", "a@b.in"]);
assert.strictEqual(readEntry(fields, options.fields, { name: "Asha" }).field, "phone");
// source is one of theirs
const sources = [{ value: "justdial", label: "Justdial" }];
assert.strictEqual(readForm({ name: "x", source: "justdial" }, { ...options, sources }).value.source, "justdial");
assert.strictEqual(readForm({ name: "x", source: "made-up" }, { ...options, sources }).value.source, "website");
console.log("website forms: all checks passed");
