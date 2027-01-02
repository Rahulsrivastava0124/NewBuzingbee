// The CRM has one address for everyone a company has, crm.buzingbee.com (crm.localhost in
// development); what each person sees comes from their role. admin.crm. and team.crm. open the
// same thing. BuzingBee onboards companies in its own panel (../AdminPanel).
import { demoAnswer } from "../pages/whatsapp/demoWhatsapp";
const { hostname: HOST, port: PORT } = window.location;
export const CRM_HOST = `crm.${HOST.replace(/^((admin|team)\.)?crm\./, "")}${PORT ? `:${PORT}` : ""}`;

// What each person may do: worked out by the server, which enforces it
export const hasAccess = (admin, feature) => admin?.access?.[feature] === true;
// A telecaller: works in the phone app and here, on their own leads. An admin who also takes calls counts as office
export const isTelecaller = (user) => user.role === "team" && Boolean(user.telecaller?.enabled);

// Set at build time, else the live API on the live domain, else the dev server's proxy (vite.config.js)
const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL?.replace(/\/$/, "") ||
  (HOST.endsWith(".buzingbee.com") ? "https://api.buzingbee.com/api" : "/api");

const AUTH_TOKEN_KEY = "authToken";
const AUTH_TOKEN_EXPIRY_KEY = "authTokenExpiry";
const TEN_DAYS_MS = 10 * 24 * 60 * 60 * 1000;

const clearStoredAuth = () => {
  localStorage.removeItem(AUTH_TOKEN_KEY);
  localStorage.removeItem(AUTH_TOKEN_EXPIRY_KEY);
};

const decodeTokenExpiry = (token) => {
  try {
    const payloadPart = token?.split(".")?.[1];
    if (!payloadPart) return null;

    const base64 = payloadPart.replace(/-/g, "+").replace(/_/g, "/");
    const normalized = base64 + "=".repeat((4 - (base64.length % 4)) % 4);
    const payload = JSON.parse(atob(normalized));

    if (payload?.exp && Number.isFinite(Number(payload.exp))) {
      return Number(payload.exp) * 1000;
    }
  } catch {
    return null;
  }

  return null;
};

// Helper function to get auth token
const getAuthToken = () => {
  const token = localStorage.getItem(AUTH_TOKEN_KEY);
  if (!token) return null;

  const tokenExpiryFromJwt = decodeTokenExpiry(token);
  const tokenExpiryFromStorage = Number(
    localStorage.getItem(AUTH_TOKEN_EXPIRY_KEY) || 0,
  );
  const expiryTime = tokenExpiryFromJwt || tokenExpiryFromStorage;

  if (expiryTime && Date.now() >= expiryTime) {
    clearStoredAuth();
    return null;
  }

  return token;
};

// Helper function to handle API responses
const handleResponse = async (response) => {
  // An expired/invalid session sends the admin back to the login screen
  if (
    response.status === 401 &&
    typeof window !== "undefined" &&
    window.location.pathname !== "/login" &&
    localStorage.getItem(AUTH_TOKEN_KEY)
  ) {
    clearStoredAuth();
    // The login page says why after the reload. office: a login of BuzingBee's admin panel
    const { office } = await response.json().catch(() => ({}));
    if (office) sessionStorage.setItem("portalNotice", JSON.stringify({ office }));
    else sessionStorage.setItem("sessionExpired", "1");
    window.location.assign("/login");
    throw new Error("Your session has expired. Please sign in again.");
  }

  if (!response.ok) {
    const error = await response
      .json()
      .catch(() => ({ message: "An error occurred" }));
    // Keep the status and body so callers can react (e.g. retryAfter on 429)
    throw Object.assign(new Error(error.message || "Request failed"), {
      status: response.status,
      data: error,
    });
  }
  return response.json();
};

const request = async (path, { method = "GET", body, params, base = "/leads", as = "json" } = {}) => {
  const query = params
    ? new URLSearchParams(Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== "")).toString()
    : "";
  const json = body && !(body instanceof FormData);
  const response = await fetch(`${API_BASE_URL}${base}${path}${query ? `?${query}` : ""}`, {
    method,
    headers: {
      Authorization: `Bearer ${getAuthToken()}`,
      "X-App": "crm", // the server lets only clients' people in from here
      ...(json ? { "Content-Type": "application/json" } : {}),
    },
    body: json ? JSON.stringify(body) : body,
  });
  return as === "blob" && response.ok ? response.blob() : handleResponse(response);
};

// Sign-in: a one-time code on WhatsApp or by email
const signIn = async (path, body) =>
  handleResponse(
    await fetch(`${API_BASE_URL}/admin/login${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...body, portal: "crm" }),
    }),
  );
export const adminAPI = {
  sendLoginOtp: (phone) => signIn("/otp/send", { phone }),
  verifyLoginOtp: (phone, code) => signIn("/otp/verify", { phone, code }),
  sendEmailLoginOtp: (email) => signIn("/email/send", { email }),
  verifyEmailLoginOtp: (email, code) => signIn("/email/verify", { email, code }),
  // One number in two companies: the one they picked, with the ticket the code gave
  loginCompany: (ticket, id) => signIn("/company", { ticket, id }),
  listUsers: async () => (await request("/users", { base: "/admin" })).admins || [],
  getProfile: () => request("/profile", { base: "/admin" }),
  updateProfile: (body) => request("/profile", { method: "PUT", body, base: "/admin" }),
};

// BuzingBee's own details, for its own salary slips
export const settingsAPI = {
  get: () => request("", { base: "/settings" }),
  // BuzingBee's own logo as a file: a picture from elsewhere can't be drawn into a PDF
  getLogoBlob: async () => {
    const res = await fetch(`${API_BASE_URL}/settings/brand/logo`);
    if (!res.ok) throw new Error("No logo");
    return res.blob();
  },
  getBrand: async () => handleResponse(await fetch(`${API_BASE_URL}/settings/brand`)),
};

export const leadAPI = {
  getAll: (params) => request("", { params }),
  getById: (id) => request(`/${id}`),
  saveView: (body) => request("/view", { method: "PUT", body }),
  create: (body) => request("", { method: "POST", body }),
  update: (id, body) => request(`/${id}`, { method: "PUT", body }),
  // already gone (someone else was quicker) is what was asked for, not an error
  delete: (id) =>
    request(`/${id}`, { method: "DELETE" }).catch((err) => {
      if (err.status !== 404) throw err;
    }),
  addActivity: (id, body) => request(`/${id}/activities`, { method: "POST", body }),
  deleteActivity: (id, activityId) => request(`/${id}/activities/${activityId}`, { method: "DELETE" }),
  // rows: CSV rows as { "<column header>": "<cell>" }
  import: (rows) => request("/import", { method: "POST", body: { rows } }),
  bulk: (body) => request("/bulk", { method: "POST", body }),
  // master lists for the lead dropdowns: { sources, industries, lostReasons }, each [{ value, label }]
  options: () => request("/options"),
  saveOptions: (body) => request("/options", { method: "PUT", body }),
  // { by: month|day|person|source, from, to: "2026-12", person }
  report: (params) => request("/reports", { params, base: "/crm" }),
};

// Calls captured by the field app (same CRM access rule; team sees only its own)
export const mobileAPI = {
  calls: (params) => request("/calls", { params, base: "/mobile" }),
  // ring a lead from the BuzingBee app on my own phone
  dial: (leadId) => request("/dial", { method: "POST", body: { leadId }, base: "/mobile" }),
  recordingUrl: (id) => request(`/recordings/${id}/url`, { base: "/mobile" }),
  // Managers: call tasks ("call this lead") for the field app
  leadTasks: (leadId) => request("/admin/tasks", { params: { leadId }, base: "/mobile" }),
  createTask: (body) => request("/admin/tasks", { method: "POST", body, base: "/mobile" }),
  cancelTask: (id) => request(`/admin/tasks/${id}/cancel`, { method: "POST", base: "/mobile" }),
  // Managers: field phones with their health status, and revoke/restore/delete
  devices: () => request("/admin/devices", { base: "/mobile" }),
  // one phone's calls, a line per number
  deviceNumbers: (id, params) => request(`/admin/devices/${id}/numbers`, { params, base: "/mobile" }),
  revokeDevice: (id) => request(`/admin/devices/${id}/revoke`, { method: "POST", base: "/mobile" }),
  restoreDevice: (id) => request(`/admin/devices/${id}/restore`, { method: "POST", base: "/mobile" }),
  deleteDevice: (id) => request(`/admin/devices/${id}`, { method: "DELETE", base: "/mobile" }),
  // Managers: telecallers (salary, incentive, allotted phone + SIM) with the month's numbers
  telecallers: (params) => request("/admin/telecallers", { params, base: "/mobile" }),
  telecaller: (id, params) => request(`/admin/telecallers/${id}`, { params, base: "/mobile" }),
  addLeave: (id, body) => request(`/admin/telecallers/${id}/leaves`, { method: "POST", body, base: "/mobile" }),
  removeLeave: (id, leaveId) =>
    request(`/admin/telecallers/${id}/leaves/${leaveId}`, { method: "DELETE", base: "/mobile" }),
  setLeaveStatus: (id, leaveId, status) =>
    request(`/admin/telecallers/${id}/leaves/${leaveId}`, { method: "PATCH", body: { status }, base: "/mobile" }),
  // Pay a finished month's salary: makes its salary slip
  paySalary: (id, month) => request(`/admin/telecallers/${id}/pay`, { method: "POST", body: { month }, base: "/mobile" }),
  // A telecaller's papers. Opening one returns a Blob: it is private and needs the sign-in header
  addTelecallerDocument: (id, kind, file) => {
    const body = new FormData();
    body.append("kind", kind);
    body.append("file", file);
    return request(`/admin/telecallers/${id}/documents`, { method: "POST", body, base: "/mobile" });
  },
  telecallerDocument: (id, docId) => request(`/admin/telecallers/${id}/documents/${docId}`, { base: "/mobile", as: "blob" }),
  removeTelecallerDocument: (id, docId) => request(`/admin/telecallers/${id}/documents/${docId}`, { method: "DELETE", base: "/mobile" }),
  createTelecaller: (body) => request("/admin/telecallers", { method: "POST", body, base: "/mobile" }),
  setTelecaller: (id, body) => request(`/admin/telecallers/${id}`, { method: "PUT", body, base: "/mobile" }),
  removeTelecaller: (id) => request(`/admin/telecallers/${id}`, { method: "DELETE", base: "/mobile" }),
};

// The signed-in user's own company
// (in the demo company WhatsApp can answer by itself, without Meta)
const crmRequest = async (path, opts) => demoAnswer(path, opts) ?? request(path, { ...opts, base: "/crm" });
const withFiles = (template, files) => {
  if (!files.length) return template;
  const body = new FormData();
  body.append("template", JSON.stringify(template));
  for (const file of files) body.append("files", file);
  return body;
};
export const crmAPI = {
  askSupport: (body) => crmRequest("/support", { method: "POST", body }), // { topic, message }
  notices: () => crmRequest("/notices"),
  readNotices: (upTo) => crmRequest("/notices/read", { method: "PUT", body: { upTo } }),
  clearNotices: (which) => crmRequest("/notices/clear", { method: "PUT", body: which }), // { id } or { upTo }
  company: () => crmRequest("/company"),
  saveBilling: (body) => crmRequest("/company/billing", { method: "PUT", body }),
  uploadLogo: (file) => {
    const body = new FormData();
    body.append("logo", file);
    return crmRequest("/company/logo", { method: "POST", body });
  },
  removeLogo: () => crmRequest("/company/logo", { method: "DELETE" }),
  dashboard: () => crmRequest("/dashboard"),
  // { widgets: keys in order, or null for the default; everyone: make it the default }
  saveWidgets: (body) => crmRequest("/dashboard/widgets", { method: "PUT", body }),
  analytics: (days) => crmRequest("/analytics", { params: { days } }),
  team: () => crmRequest("/team"),
  savePerson: (id, body) => crmRequest(id ? `/team/${id}` : "/team", { method: id ? "PUT" : "POST", body }),
  removePerson: (id) => crmRequest(`/team/${id}`, { method: "DELETE" }),
  saveRole: (id, body) => crmRequest(id ? `/roles/${id}` : "/roles", { method: id ? "PUT" : "POST", body }),
  removeRole: (id) => crmRequest(`/roles/${id}`, { method: "DELETE" }),
  // their own WhatsApp numbers, joined through Meta
  whatsapp: () => crmRequest("/whatsapp"),
  realWhatsapp: () => request("/whatsapp", { base: "/crm" }), // never the demo's
  connectWhatsApp: (body) => crmRequest("/whatsapp/connect", { method: "POST", body }),
  finishWhatsApp: (body) => crmRequest("/whatsapp/finish", { method: "POST", body }),
  mainWhatsApp: (id) => crmRequest(`/whatsapp/numbers/${id}/main`, { method: "PUT" }),
  whatsappHealth: (id) => crmRequest(`/whatsapp/numbers/${id}/health`),
  whatsappProfile: (id) => crmRequest(`/whatsapp/numbers/${id}/profile`),
  saveWhatsappProfile: (id, fields) => {
    const body = new FormData();
    for (const [key, value] of Object.entries(fields)) body.append(key, value);
    return crmRequest(`/whatsapp/numbers/${id}/profile`, { method: "PUT", body });
  },
  disconnectWhatsApp: (id) => crmRequest(`/whatsapp/numbers/${id}`, { method: "DELETE" }),
  templates: () => crmRequest("/whatsapp/templates"),
  // files: the photo, video or PDF on top, or the one of each card
  createTemplate: (template, files) => crmRequest("/whatsapp/templates", { method: "POST", body: withFiles(template, files) }),
  // template.kept: which of its files stay (services/whatsappTemplates on the server)
  updateTemplate: (id, template, files) => crmRequest(`/whatsapp/templates/${id}`, { method: "PUT", body: withFiles(template, files) }),
  checkTemplate: (body) => crmRequest("/whatsapp/templates/check", { method: "POST", body }),
  readyTemplates: (language) => crmRequest(`/whatsapp/library?language=${encodeURIComponent(language)}`),
  createReady: (body) => crmRequest("/whatsapp/library", { method: "POST", body }),
  deleteTemplate: (id) => crmRequest(`/whatsapp/templates/${id}`, { method: "DELETE" }),
  // the message a new lead gets by itself
  saveWelcome: (body) => crmRequest("/whatsapp/welcome", { method: "PUT", body }),
  saveFollowUp: (body) => crmRequest("/whatsapp/follow-up", { method: "PUT", body }),
  // about what is left in their Meta wallet
  whatsappWallet: () => crmRequest("/whatsapp/wallet"),
  forms: () => crmRequest("/forms"),
  createForm: (body) => crmRequest("/forms", { method: "POST", body }),
  updateForm: (id, body) => crmRequest(`/forms/${id}`, { method: "PUT", body }),
  deleteForm: (id) => crmRequest(`/forms/${id}`, { method: "DELETE" }),
  whatsappSpend: (month) => crmRequest("/whatsapp/spend", { params: { month } }),
  saveWhatsappWallet: (amount) => crmRequest("/whatsapp/wallet", { method: "PUT", body: { amount } }),
  chats: () => crmRequest("/whatsapp/chats"),
  chat: (phone) => crmRequest(`/whatsapp/chats/${encodeURIComponent(phone)}`),
  sendWhatsApp: (body) => crmRequest("/whatsapp/messages", { method: "POST", body }),
  chatFile: (id) => crmRequest(`/whatsapp/messages/${id}/file`, { as: "blob" }),
  // their Facebook Pages, whose ads bring leads
  facebook: () => crmRequest("/facebook"),
  connectFacebook: (body) => crmRequest("/facebook/connect", { method: "POST", body }),
  saveFacebookPage: (id, body) => crmRequest(`/facebook/${id}`, { method: "PUT", body }),
  disconnectFacebook: (id) => crmRequest(`/facebook/${id}`, { method: "DELETE" }),
  // offers to many leads
  campaigns: () => crmRequest("/campaigns"),
  campaign: (id) => crmRequest(`/campaigns/${id}`),
  countCampaign: (audience) => crmRequest("/campaigns/count", { method: "POST", body: { audience } }),
  saveCampaign: (id, body) => crmRequest(id ? `/campaigns/${id}` : "/campaigns", { method: id ? "PUT" : "POST", body }),
  stopCampaign: (id) => crmRequest(`/campaigns/${id}/stop`, { method: "POST" }),
  resumeCampaign: (id) => crmRequest(`/campaigns/${id}/resume`, { method: "POST" }),
  removeCampaign: (id) => crmRequest(`/campaigns/${id}`, { method: "DELETE" }),
};

// Auth helpers
export const authHelper = {
  saveToken: (token, expiresAt) => {
    const parsedExpiresAt = Number(expiresAt);
    const expiryTime =
      (Number.isFinite(parsedExpiresAt) && parsedExpiresAt > 0
        ? parsedExpiresAt
        : null) ||
      decodeTokenExpiry(token) ||
      Date.now() + TEN_DAYS_MS;
    localStorage.setItem(AUTH_TOKEN_KEY, token);
    localStorage.setItem(AUTH_TOKEN_EXPIRY_KEY, String(expiryTime));
  },

  removeToken: () => {
    clearStoredAuth();
  },

  isAuthenticated: () => {
    return !!getAuthToken();
  },
};
