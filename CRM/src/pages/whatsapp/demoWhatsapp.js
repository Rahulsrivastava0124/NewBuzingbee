// WhatsApp in the demo company, without Meta: while it has an example number, this answers in place of the
// server (services/api.js), so every WhatsApp page can be tried. It starts with two; "Connect a number" shows
// how one more joins. Nothing leaves the browser, and a refresh forgets all but which numbers there are.
import { DEMO_CHATS } from "./demoChats.js";
import { STARTERS } from "./starters.js";
import { LANGUAGE, varsIn, VERTICAL } from "./words.js";

const KEY = "crmDemoWhatsapp";
const DAY = 86400000;
const REVIEW = 20000; // how long "Meta" checks a template here
const META = "https://business.facebook.com/";
let company = false; // is the signed-in company the demo?
let now = null; // what was made since the page opened

export const setDemoCompany = (is) => {
  company = is === true;
};
// The numbers, as 1, 2, 3, the main one first
const numbers = () => {
  try {
    const kept = JSON.parse(localStorage.getItem(KEY));
    if (Array.isArray(kept)) return kept;
  } catch {
    // not ours
  }
  return [1, 2];
};
const keep = (list) => localStorage.setItem(KEY, JSON.stringify(list));
const phoneOf = (n) => `+91 55500 ${String(n).padStart(5, "0")}`; // no Indian mobile starts with 5
const NAMES = ["Sales", "Support"];
export const demoJoined = () => company && numbers().length > 0;
const nextNumber = () => Math.max(0, ...numbers()) + 1;
export const nextDemoPhone = () => phoneOf(nextNumber());
export const joinDemo = () => keep([...numbers(), nextNumber()]);

const templateOf = (form, id, at = 0) => ({
  id,
  name: form.name,
  category: form.category,
  kind: form.kind || "",
  language: form.language,
  made: at,
  reason: "",
  quality: "",
  media: null,
  header: form.header || "",
  body: form.body || "",
  footer: form.footer || "",
  buttons: form.buttons || [],
  cards: [],
  examples: form.examples || [],
  headerVars: varsIn(form.header || ""),
  bodyVars: varsIn(form.body || ""),
  validity: form.validity || 0,
  warn: form.warn ?? true,
  main: true,
});
const shown = ({ made, ...t }) => ({ ...t, numberId: String(numbers()[0]), phones: [phoneOf(numbers()[0])], status: Date.now() - made < REVIEW ? "PENDING" : "APPROVED" });
const fresh = () => ({
  templates: [...STARTERS.filter((s) => s.form.language === "en"), ...STARTERS.filter((s) => s.form.language === "hi").slice(0, 6)].map((s, i) => templateOf(s.form, `55500100${String(i + 1).padStart(2, "0")}`)),
  chats: DEMO_CHATS.map((c) => ({ phone: c.phone, name: c.name, messages: [...c.messages] })),
  files: {},
  profile: { photo: "", about: "We reply within an hour", description: "Home and office interiors, made to order.", vertical: "RETAIL", address: "Main Road, Dhanbad", email: "hello@demo.example", website: "https://demo.example", website2: "" },
  welcome: {
    on: true,
    templateId: "5550010001",
    sources: ["website", "facebook"],
    fills: [
      { part: "body", name: "1", from: "name", text: "there" },
      { part: "body", name: "2", from: "product", text: "our products" },
    ],
    problem: "",
  },
  followUp: { on: false, templateId: "", sources: [], fills: [], problem: "" },
  made: 0,
});

// A month of messages, the same each time it is asked for
const spendOf = (month) => {
  const [year, m] = month.split("-").map(Number);
  const days = [];
  for (let d = new Date(year, m - 1, 1); d.getMonth() === m - 1 && d <= new Date(); d.setDate(d.getDate() + 1)) {
    const n = (d.getDate() * 7 + m * 3) % 11;
    if (d.getDay() === 0) continue;
    const campaign = d.getDate() % 9 === 2 ? 60 : 0;
    const campaigns = Math.round(campaign * 102) / 100;
    days.push({ day: `${month}-${String(d.getDate()).padStart(2, "0")}`, sent: 12 + n + campaign, charged: 4 + n + campaign, campaigns, spent: Math.round((campaigns + (4 + n) * 0.14) * 100) / 100, unpriced: 0 });
  }
  const sum = (key) => Math.round(days.reduce((s, d) => s + d[key], 0) * 100) / 100;
  return { month, days, total: { sent: sum("sent"), charged: sum("charged"), campaigns: sum("campaigns"), spent: sum("spent"), unpriced: 0 } };
};

// a form with files has the rest as text in it
const read = (body) => (typeof FormData !== "undefined" && body instanceof FormData ? Object.fromEntries(body) : body || {});
const formIn = (body) => {
  const b = read(body);
  const files = body === b ? [] : body.getAll("files");
  return { form: b.template ? JSON.parse(b.template) : b, files };
};
// The photos of a template. kept: the places that keep theirs (TemplateDialog)
const withPictures = (t, form, files, old) => {
  const rest = [...files];
  const had = old ? (old.cards.length ? old.cards.map((c) => c.media) : [old.media]) : [];
  const next = (at) => {
    const kept = form.kept?.[at];
    if (kept !== null && kept !== undefined) return had[kept];
    const file = rest.shift();
    return file ? { type: form.headerType, url: URL.createObjectURL(file) } : null;
  };
  if (form.cards?.length) return { ...t, cards: form.cards.map((c, i) => ({ ...c, media: next(i) })) };
  return ["IMAGE", "VIDEO", "DOCUMENT"].includes(form.headerType) ? { ...t, media: next(0) } : t;
};

const send = (body) => {
  const b = read(body);
  let text = b.text || "";
  if (b.templateId) {
    const t = now.templates.find((x) => x.id === b.templateId);
    const put = (words, values = {}) => words.replace(/\{\{\s*(\w+)\s*\}\}/g, (whole, name) => values[name] || whole);
    text = [put(t.header, b.header), put(t.body, b.body), t.footer].filter(Boolean).join("\n\n");
  }
  const phone = b.phone.startsWith("demo-") ? b.phone : b.phone.replace(/\D/g, "");
  if (!phone.startsWith("demo-") && phone.length < 10) throw Object.assign(new Error("Enter a 10-digit mobile number"), { data: { fields: { phone: "Enter a 10-digit mobile number" } } });
  let chat = now.chats.find((c) => c.phone === phone);
  if (!chat) now.chats.push((chat = { phone, name: "", messages: [] }));
  const id = `made-${(now.made += 1)}`;
  if (b.file) now.files[id] = b.file;
  chat.messages.push({ id, direction: "out", text, status: "delivered", at: new Date().toISOString(), options: b.options, ...(b.file && { file: { mime: b.file.type, name: b.file.name } }) });
  return { id };
};

const answers = (method, path, body, params) => {
  const [, what = "", id = "", more = ""] = path.split("?")[0].slice(1).split("/").map(decodeURIComponent);
  const at = `${method} ${what}${id && "/:id"}${more && `/${more}`}`;
  switch (at) {
    case "GET ": {
      const accounts = numbers().map((n) => ({
        id: String(n), wabaId: "demo", phoneNumberId: `5550010000${String(n).padStart(2, "0")}`, phone: phoneOf(n), name: NAMES[n - 1] || `Branch ${n}`, photo: now.profile.photo, quality: "GREEN", status: "CONNECTED", limit: "TIER_1K",
        ready: true, lost: false, problem: "", needsPin: false, endsAt: null, connectedAt: new Date(Date.now() - Math.max(0, 50 - n * 15) * DAY).toISOString(), connectedBy: "", welcome: now.welcome, followUp: now.followUp, manager: META, social: META,
      }));
      return {
        signup: null, account: accounts[0], accounts, automation: true,
        categories: ["MARKETING", "UTILITY", "AUTHENTICATION"], languages: Object.keys(LANGUAGE),
        sources: [["website", "Website"], ["facebook", "Facebook"], ["google", "Google"], ["referral", "Referral"]].map(([value, label]) => ({ value, label })),
      };
    }
    case "GET numbers/:id/health": return { state: "AVAILABLE", problems: [] };
    case "GET numbers/:id/profile": return { profile: now.profile, verticals: Object.keys(VERTICAL) };
    case "PUT numbers/:id/profile": {
      const { photo, ...rest } = read(body);
      now.profile = { ...now.profile, ...rest, ...(photo && { photo: URL.createObjectURL(photo) }) };
      return {};
    }
    case "PUT numbers/:id/main": keep([Number(id), ...numbers().filter((n) => n !== Number(id))]); return {};
    case "DELETE numbers/:id": keep(numbers().filter((n) => n !== Number(id))); return {};
    case "GET templates": return { templates: now.templates.map(shown), missing: [] };
    case "POST templates/:id": { // templates/check. Only what is plainly missing; the real one asks for more
      const fields = { ...(!body.name?.trim() && { name: "Give it a name" }), ...(body.kind !== "CODE" && !body.body?.trim() && { body: "Write the message" }) };
      if (Object.keys(fields).length) throw Object.assign(new Error("Check the form"), { data: { fields } });
      return {};
    }
    case "POST templates": {
      const { form, files } = formIn(body);
      now.templates.unshift(withPictures(templateOf(form, `55500200${String((now.made += 1)).padStart(2, "0")}`, Date.now()), form, files));
      return {};
    }
    case "PUT templates/:id": {
      const { form, files } = formIn(body);
      now.templates = now.templates.map((t) => (t.id === id ? withPictures(templateOf(form, id, Date.now()), form, files, t) : t));
      return {};
    }
    case "DELETE templates/:id":
      now.templates = now.templates.filter((t) => t.id !== id);
      return {};
    case "GET library": return { templates: [] }; // Meta's own; ours show without it
    case "PUT welcome": now.welcome = { ...now.welcome, ...body }; return {};
    case "PUT follow-up": now.followUp = { ...now.followUp, ...body }; return {};
    case "GET spend": return spendOf(params.month);
    case "GET chats": return { chats: now.chats.map((c) => ({ ...c.messages.at(-1), phone: c.phone, name: c.name })).sort((a, b) => b.at.localeCompare(a.at)) };
    case "GET chats/:id": {
      const chat = now.chats.find((c) => c.phone === id) || { name: "", messages: [] };
      const wrote = chat.messages.findLast((m) => m.direction === "in");
      const until = wrote && new Date(wrote.at).getTime() + DAY;
      return { name: chat.name, lead: null, number: "", openUntil: until > Date.now() ? new Date(until).toISOString() : null, messages: [...chat.messages] };
    }
    case "POST messages": return send(body);
    case "GET messages/:id/file": return now.files[id];
    default: throw new Error("This is not part of the demo");
  }
};

// undefined: not ours, ask the server
export const demoAnswer = (path, { method = "GET", body, params } = {}) => {
  if (!/^\/whatsapp(\/|$|\?)/.test(path) || !demoJoined()) return undefined;
  now ||= fresh();
  return answers(method, path, body, params);
};
