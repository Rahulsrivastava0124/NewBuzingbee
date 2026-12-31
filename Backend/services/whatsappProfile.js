// What customers see when they open a client's number on WhatsApp, and whether the number can send.
const { setup, graph } = require("./whatsappCloud");
const { tokenOf } = require("./whatsappSend");

const FIELDS = "about,address,description,email,profile_picture_url,websites,vertical";
const LIMITS = { about: 139, address: 256, description: 512, email: 128 };
const VERTICALS = [
  "PROF_SERVICES", "RETAIL", "APPAREL", "AUTO", "BEAUTY", "EDU", "ENTERTAIN", "EVENT_PLAN", "FINANCE", "GROCERY", "GOVT",
  "HEALTH", "HOTEL", "NONPROFIT", "RESTAURANT", "TRAVEL", "OTHER",
];

const profileOf = async (account) => {
  const { data = [] } = await graph(`${account.phoneNumberId}/whatsapp_business_profile`, { token: tokenOf(account), params: { fields: FIELDS } });
  const { about = "", address = "", description = "", email = "", profile_picture_url: photo = "", websites = [], vertical = "" } = data[0] || {};
  return { about, address, description, email, photo, website: websites[0] || "", website2: websites[1] || "", vertical };
};

const site = (text) => {
  if (!text) return "";
  try {
    const url = new URL(/^[a-z][a-z\d+.-]*:/i.test(text) ? text : `https://${text}`);
    return /^https?:$/.test(url.protocol) && url.hostname.includes(".") && url.href.length <= 256 ? url.href : null;
  } catch {
    return null;
  }
};

// The form against what Meta has now: { change } with only what is different, or { fields } with what is wrong
const readProfile = (input = {}, now) => {
  const text = (key) => (typeof input[key] === "string" ? input[key].trim() : now[key]);
  const change = {};
  const fields = {};
  for (const [key, most] of Object.entries(LIMITS)) {
    const value = text(key);
    if (value === now[key]) continue;
    if (value.length > most) fields[key] = `${most} letters at most`;
    change[key] = value;
  }
  if (change.about === "") fields.about = "Meta does not let this be empty once it is filled";
  if (change.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(change.email)) fields.email = "This is not an email address";
  if (text("vertical") !== now.vertical) {
    change.vertical = text("vertical");
    if (!VERTICALS.includes(change.vertical)) fields.vertical = "Choose one of the list";
  }
  if (text("website") !== now.website || text("website2") !== now.website2) {
    const sites = ["website", "website2"].map((key) => {
      const url = site(text(key));
      if (url === null) fields[key] = "Write it like https://example.com";
      return url;
    });
    change.websites = sites.filter(Boolean);
  }
  return Object.keys(fields).length ? { fields } : { change };
};

// Meta keeps the photo first, and gives a handle for it
const savePhoto = async (token, { buffer, mimetype }) => {
  const { id } = await graph(`${setup().appId}/uploads`, { method: "POST", token, params: { file_name: `photo.${mimetype.split("/")[1]}`, file_length: buffer.length, file_type: mimetype } });
  return (await graph(id, { method: "POST", token, file: buffer })).h;
};

const saveProfile = async (account, change, photo) => {
  const token = tokenOf(account);
  const body = { ...change, ...(photo && { profile_picture_handle: await savePhoto(token, photo) }) };
  if (Object.keys(body).length) await graph(`${account.phoneNumberId}/whatsapp_business_profile`, { method: "POST", token, body: { messaging_product: "whatsapp", ...body } });
};

// Meta's codes for calls over SIP, which the CRM doesn't use: its "not set up" is no fault here
const isAboutCalls = ({ error_code: code }) => Math.floor(code / 1000) === 138;
// { state: "AVAILABLE" | "LIMITED" | "BLOCKED", problems: [{ of: "BUSINESS", text, fix }] }
const healthOf = async (account) => {
  const { health_status: h = {} } = await graph(account.phoneNumberId, { token: tokenOf(account), params: { fields: "health_status" } });
  const problems = (h.entities || []).flatMap(({ entity_type: of, errors = [], additional_info: info = [] }) => [
    ...errors.filter((e) => !isAboutCalls(e)).map((e) => ({ of, text: e.error_description || "", fix: e.possible_solution || "" })),
    ...info.map((text) => ({ of, text, fix: "" })),
  ]);
  return { state: h.can_send_message || "", problems };
};

module.exports = { VERTICALS, profileOf, readProfile, saveProfile, healthOf };
