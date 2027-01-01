// Meta's WhatsApp Cloud API, for the clients' own numbers. BuzingBee's own messages (sign-in codes,
// invoices) go through authkey.io instead: utils/whatsappOtp.js.
const crypto = require("crypto");

const setup = () => ({
  appId: process.env.META_APP_ID || "",
  secret: process.env.META_APP_SECRET || "",
  configId: process.env.META_WHATSAPP_CONFIG_ID || "",
  version: process.env.META_GRAPH_VERSION || "v27.0",
});
const isReady = () => {
  const s = setup();
  return Boolean(s.appId && s.secret && s.configId);
};

// Meta's answer, or an error with its own words (`meta: true`) and code. In place of a body, `file`: bytes, or `form`: a FormData
const graph = async (path, { method = "GET", token, params, body, file, form } = {}) => {
  const query = params ? `?${new URLSearchParams(params)}` : "";
  let res;
  try {
    res = await fetch(`https://graph.facebook.com/${setup().version}/${path}${query}`, {
      method,
      headers: { ...(token && { Authorization: `Bearer ${token}` }), ...(body && { "Content-Type": "application/json" }), ...(file && { file_offset: "0" }) },
      body: file || form || (body && JSON.stringify(body)),
      signal: AbortSignal.timeout(file || form ? 90000 : 20000),
    });
  } catch {
    throw Object.assign(new Error("Meta did not answer. Please try again."), { meta: true });
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.error) {
    const e = data.error || {};
    const words = [e.error_user_title, e.error_user_msg].filter(Boolean).join(": ") || e.error_data?.details || e.message;
    throw Object.assign(new Error(words || `Meta answered ${res.status}`), { meta: true, code: e.code });
  }
  return data;
};

// Every page of a list
const graphAll = async (path, { params, ...rest }) => {
  const out = [];
  let after;
  do {
    const { data = [], paging } = await graph(path, { ...rest, params: { ...params, limit: 100, ...(after && { after }) } });
    out.push(...data);
    after = paging?.next && paging.cursors?.after;
  } while (after && out.length < 2000);
  return out;
};

// A picture or file Meta keeps first, for a profile or a new template: gives the handle for it
const uploadSample = async (token, { buffer, mimetype }) => {
  const { id } = await graph(`${setup().appId}/uploads`, { method: "POST", token, params: { file_name: `file.${mimetype.split("/")[1]}`, file_length: buffer.length, file_type: mimetype } });
  return (await graph(id, { method: "POST", token, file: buffer })).h;
};

// The one-time code of Meta's window for a key to that client's account
const tokenFor = async (code) => {
  const { appId, secret } = setup();
  const { access_token: token, expires_in: seconds } = await graph("oauth/access_token", {
    params: { client_id: appId, client_secret: secret, code },
  });
  return { token, endsAt: seconds ? new Date(Date.now() + seconds * 1000) : null };
};

// Was this webhook really sent by Meta? `raw` is the body exactly as it came
const isFromMeta = (raw, header) => {
  const { secret } = setup();
  if (!secret || !raw || typeof header !== "string") return false;
  const ours = Buffer.from(`sha256=${crypto.createHmac("sha256", secret).update(raw).digest("hex")}`);
  const theirs = Buffer.from(header);
  return ours.length === theirs.length && crypto.timingSafeEqual(ours, theirs);
};

module.exports = { setup, isReady, graph, graphAll, uploadSample, tokenFor, isFromMeta };
