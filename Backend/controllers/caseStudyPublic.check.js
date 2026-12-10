// Run: node controllers/caseStudyPublic.check.js  (no database needed: the model is stubbed)
// Visitors get published case studies only, without the admin who wrote them.
const assert = require("assert");
const CaseStudy = require("../models/CaseStudy");
const caseStudies = require("./caseStudyController");

const rows = [
  { _id: "1", slug: "live", status: "published", title: "Live", createdBy: "admin1" },
  { _id: "2", slug: "draft", status: "draft", title: "Draft", createdBy: "admin1" },
];

// mimics the query chain the controller uses: filter, optional projection, sort
const matches = (q) => (row) =>
  Object.entries(q).every(([k, v]) => k === "$or" || String(row[k]) === String(v));
const project = (row, fields) =>
  fields === "-createdBy" ? (({ createdBy: _hidden, ...rest }) => rest)(row) : row;
const chain = (pick) => {
  let fields = "";
  const q = {
    select: (f) => ((fields = f), q),
    sort: () => q,
    then: (ok, fail) => Promise.resolve(pick(fields)).then(ok, fail),
  };
  return q;
};
CaseStudy.find = (q) => chain((f) => rows.filter(matches(q)).map((r) => project(r, f)));
CaseStudy.findOne = (q) =>
  chain((f) => {
    const r = rows.find(matches(q));
    return r ? project(r, f) : null;
  });
CaseStudy.findById = (id) =>
  chain((f) => {
    const r = rows.find((x) => x._id === id);
    return r ? project(r, f) : null;
  });
CaseStudy.exists = async (q) => rows.some(matches(q));
CaseStudy.updateOne = async () => ({});

const call = async (handler, { params = {}, query = {}, admin } = {}) => {
  const res = {
    code: 200,
    status(c) {
      this.code = c;
      return this;
    },
    json(b) {
      this.body = b;
      return this;
    },
  };
  await handler({ params, query, admin }, res);
  return res;
};

(async () => {
  const list = await call(caseStudies.getAllCaseStudies);
  assert.deepStrictEqual(list.body.caseStudies.map((c) => c.slug), ["live"]);
  assert.ok(!("createdBy" in list.body.caseStudies[0]), "list hides createdBy");

  const draftsAsked = await call(caseStudies.getAllCaseStudies, { query: { status: "draft" } });
  assert.deepStrictEqual(draftsAsked.body.caseStudies.map((c) => c.slug), ["live"]);

  const bySlug = await call(caseStudies.getCaseStudyBySlug, { params: { slug: "live" } });
  assert.strictEqual(bySlug.code, 200);
  assert.ok(!("createdBy" in bySlug.body.caseStudy), "slug read hides createdBy");

  const draftSlug = await call(caseStudies.getCaseStudyBySlug, { params: { slug: "draft" } });
  assert.strictEqual(draftSlug.code, 404);

  const byId = await call(caseStudies.getCaseStudyById, { params: { id: "1" } });
  assert.ok(!("createdBy" in byId.body.caseStudy), "id read hides createdBy");
  assert.strictEqual((await call(caseStudies.getCaseStudyById, { params: { id: "2" } })).code, 404);

  // the admin panel still sees drafts and authorship
  const admin = { id: "admin1" };
  const all = await call(caseStudies.getAllCaseStudies, { admin });
  assert.strictEqual(all.body.caseStudies.length, 2);
  assert.strictEqual(all.body.caseStudies[0].createdBy, "admin1");

  console.log("caseStudyPublic.check: ok");
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
