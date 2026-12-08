// Run: node controllers/services.check.js  (no database needed: the model is stubbed)
const assert = require("assert");
const express = require("express");
const Service = require("../models/Service");
const { requireSuper } = require("../middleware/authMiddleware");
const service = require("./serviceController");

const rows = [];
let nextId = 1;
const id = () => `6accce58a1c5368f1a62${String(nextId++).padStart(4, "0")}`;
Service.find = (filter) => ({ sort: async () => rows.filter((r) => filter.active === undefined || r.active === filter.active) });
Service.findOne = async (q) => rows.find((r) => q.name.test(r.name) && (!q._id || r._id !== q._id.$ne)) || null;
Service.create = async (doc) => {
  const row = { active: true, rate: 0, ...doc, _id: id() };
  rows.push(row);
  return row;
};
Service.findByIdAndUpdate = async (rid, data) => {
  const row = rows.find((r) => r._id === rid);
  return row ? Object.assign(row, data) : null;
};
Service.findByIdAndDelete = async (rid) => {
  const i = rows.findIndex((r) => r._id === rid);
  return i < 0 ? null : rows.splice(i, 1)[0];
};

const app = express();
app.use(express.json());
app.use((req, _res, next) => {
  req.admin = { id: "me", role: req.headers["x-role"] || "super" };
  next();
});
app.get("/s", service.getServices);
app.post("/s", requireSuper, service.createService);
app.put("/s/:id", requireSuper, service.updateService);
app.delete("/s/:id", requireSuper, service.deleteService);

(async () => {
  const server = app.listen(0);
  const base = `http://127.0.0.1:${server.address().port}`;
  const call = (method, path, body, role) =>
    fetch(`${base}${path}`, { method, headers: { "Content-Type": "application/json", "x-role": role || "super" }, body: body && JSON.stringify(body) });
  try {
    let res = await call("POST", "/s", { name: " SEO package ", rate: "15000", sac: "998361", unit: "per month" });
    assert.strictEqual(res.status, 201, await res.clone().text());
    const seo = (await res.json()).service;
    assert.strictEqual(seo.name, "SEO package");
    assert.strictEqual(seo.rate, 15000);

    // only the super admin edits the list; everyone with bills reads it
    res = await call("POST", "/s", { name: "Logo design" }, "team");
    assert.strictEqual(res.status, 403);
    res = await call("GET", "/s", undefined, "team");
    assert.strictEqual((await res.json()).services.length, 1);

    for (const bad of [{ name: "" }, { name: "X", rate: -5 }, { name: "X", rate: "abc" }, { name: "X", sac: "12" }, { name: "seo PACKAGE" }]) {
      res = await call("POST", "/s", bad);
      assert.strictEqual(res.status, 400, JSON.stringify(bad));
    }

    // switched off: gone from the picker, still in the full list
    res = await call("PUT", `/s/${seo._id}`, { active: false });
    assert.strictEqual(res.status, 200);
    assert.strictEqual((await (await call("GET", "/s")).json()).services.length, 0);
    assert.strictEqual((await (await call("GET", "/s?all=1")).json()).services.length, 1);

    res = await call("PUT", "/s/not-an-id", { name: "Y" });
    assert.strictEqual(res.status, 404);
    res = await call("DELETE", `/s/${seo._id}`);
    assert.strictEqual(res.status, 200);
    assert.strictEqual(rows.length, 0);
    console.log("services checks passed");
  } finally {
    server.close();
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
