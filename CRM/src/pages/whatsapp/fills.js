export const FROM = { name: "Customer's name", product: "Product they want", person: "Who has the lead", text: "Same words for everyone" };
const SAMPLE = { name: "Asha", product: "Website design", person: "Ravi" };

export const blanksOf = (t) => [...t.headerVars.map((name) => ["header", name]), ...t.bodyVars.map((name) => ["body", name])];
export const fillFor = (fills, part, name) => fills.find((f) => f.part === part && f.name === name) || { part, name, from: "", text: "" };
// The blanks of one part filled in, to show the message: { "1": "Asha" }
export const sampleOf = (template, fills, part) =>
  Object.fromEntries(
    blanksOf(template)
      .filter(([p]) => p === part)
      .map(([, name]) => [name, SAMPLE[fillFor(fills, part, name).from] || fillFor(fills, part, name).text]),
  );
