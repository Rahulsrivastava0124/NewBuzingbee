// Push notifications to the field app over FCM HTTP v1. No Firebase SDK: we sign
// the Google OAuth assertion with jsonwebtoken (already a dependency) and call the
// REST endpoint with fetch.
//
// Configure with a Firebase service account (Project settings → Service accounts →
// Generate new private key), copied into .env:
//   FIREBASE_PROJECT_ID=...
//   FIREBASE_CLIENT_EMAIL=...@....iam.gserviceaccount.com
//   FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"
// Without these, every send is a silent no-op, so nothing else breaks.
const jwt = require("jsonwebtoken");
const Device = require("../models/Device");

const SCOPE = "https://www.googleapis.com/auth/firebase.messaging";
const TOKEN_URL = "https://oauth2.googleapis.com/token";

const config = () => ({
  projectId: process.env.FIREBASE_PROJECT_ID || "",
  clientEmail: process.env.FIREBASE_CLIENT_EMAIL || "",
  // .env stores the key's newlines as "\n"
  privateKey: (process.env.FIREBASE_PRIVATE_KEY || "").replace(/\\n/g, "\n"),
});

const isPushEnabled = () => {
  const c = config();
  return Boolean(c.projectId && c.clientEmail && c.privateKey);
};

// Google access tokens last an hour; reuse until a minute before expiry.
let cached = { token: "", expiresAt: 0 };

const getAccessToken = async () => {
  if (cached.token && Date.now() < cached.expiresAt - 60_000) return cached.token;
  const { clientEmail, privateKey } = config();
  const now = Math.floor(Date.now() / 1000);
  const assertion = jwt.sign(
    { iss: clientEmail, scope: SCOPE, aud: TOKEN_URL, iat: now, exp: now + 3600 },
    privateKey,
    { algorithm: "RS256" },
  );
  const res = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion }),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok || !body.access_token) throw new Error(`Google auth failed (${res.status})`);
  cached = { token: body.access_token, expiresAt: Date.now() + (body.expires_in || 3600) * 1000 };
  return cached.token;
};

// FCM data values must be strings.
const stringData = (data = {}) =>
  Object.fromEntries(Object.entries(data).filter(([, v]) => v != null).map(([k, v]) => [k, String(v)]));

// The FCM message body for one device token.
const buildMessage = (token, { title, body, data }) => ({
  message: {
    token,
    notification: { title, body },
    data: stringData(data),
    android: { priority: "high", notification: { channel_id: "default" } },
  },
});

// A token FCM says is dead (app uninstalled / token rotated) → stop using it.
const isDeadToken = (status, body) =>
  status === 404 ||
  (status === 400 && /registration token|INVALID_ARGUMENT/i.test(JSON.stringify(body || {}))) ||
  /UNREGISTERED/.test(JSON.stringify(body || {}));

const sendToToken = async (token, payload) => {
  const { projectId } = config();
  const res = await fetch(`https://fcm.googleapis.com/v1/projects/${projectId}/messages:send`, {
    method: "POST",
    headers: { Authorization: `Bearer ${await getAccessToken()}`, "Content-Type": "application/json" },
    body: JSON.stringify(buildMessage(token, payload)),
  });
  const body = await res.json().catch(() => ({}));
  return { ok: res.ok, status: res.status, body };
};

// Push to every active phone of one CRM user. Never throws: a failed push must
// not break the request that triggered it. Returns how many phones it reached.
const notifyAdmin = async (adminId, payload) => {
  if (!isPushEnabled() || !adminId) return 0;
  try {
    const devices = await Device.find({ admin: adminId, revokedAt: null, fcmToken: { $nin: ["", null] } });
    let sent = 0;
    for (const d of devices) {
      const r = await sendToToken(d.fcmToken, payload);
      if (r.ok) sent += 1;
      else if (isDeadToken(r.status, r.body)) await Device.updateOne({ _id: d._id }, { $set: { fcmToken: "" } });
      else console.warn("[push] send failed:", r.status);
    }
    return sent;
  } catch (error) {
    console.warn("[push] notify failed:", error.message);
    return 0;
  }
};

// Fire-and-forget form for request handlers.
const notifyInBackground = (adminId, payload) => {
  notifyAdmin(adminId, payload).catch(() => {});
};

module.exports = { isPushEnabled, notifyAdmin, notifyInBackground, _internals: { buildMessage, stringData, isDeadToken } };
