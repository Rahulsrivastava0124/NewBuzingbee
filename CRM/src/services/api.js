// The CRM has two addresses: admin.crm. (a company's owner and admins) and team.crm. (the
// rest of its office); on buzingbee.com in production, on *.localhost in development. Plain
// localhost counts as admin.crm. BuzingBee onboards companies in its own panel (../AdminPanel).
const PORTALS = ["admin.crm", "team.crm"];
const { hostname: HOST, port: PORT } = window.location;
export const PORTAL = PORTALS.find((p) => HOST.startsWith(`${p}.`)) || "admin.crm";

// The other one on the same domain: "team.crm" -> team.crm.buzingbee.com
export const portalHost = (portal) =>
  `${portal}.${HOST.startsWith(`${PORTAL}.`) ? HOST.slice(PORTAL.length + 1) : HOST}${PORT ? `:${PORT}` : ""}`;

// Which CRM a user may open, and what each may do there: worked out by the server, which enforces it
export const canUseCrm = (admin) => Boolean(admin) && (admin.role === "super" || admin.access?.crm === true);
export const hasAccess = (admin, feature) =>
  Boolean(admin) && (admin.role === "super" || admin.access?.[feature] === true);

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
    // The login page shows this as a toast after the reload
    sessionStorage.setItem("sessionExpired", "1");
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
      body: JSON.stringify({ ...body, portal: PORTAL }),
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
  getBrand: async () => handleResponse(await fetch(`${API_BASE_URL}/settings/brand`)),
};

export const leadAPI = {
  getAll: (params) => request("", { params }),
  getById: (id) => request(`/${id}`),
  create: (body) => request("", { method: "POST", body }),
  update: (id, body) => request(`/${id}`, { method: "PUT", body }),
  delete: (id) => request(`/${id}`, { method: "DELETE" }),
  addActivity: (id, body) => request(`/${id}/activities`, { method: "POST", body }),
  deleteActivity: (id, activityId) => request(`/${id}/activities/${activityId}`, { method: "DELETE" }),
  // rows: CSV rows as { "<column header>": "<cell>" }
  import: (rows) => request("/import", { method: "POST", body: { rows } }),
  bulk: (body) => request("/bulk", { method: "POST", body }),
  // master lists for the lead dropdowns: { sources, industries, lostReasons }, each [{ value, label }]
  options: () => request("/options"),
  saveOptions: (body) => request("/options", { method: "PUT", body }),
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

// admin.crm / team.crm: the signed-in user's own company
const crmRequest = (path, opts) => request(path, { ...opts, base: "/crm" });
export const crmAPI = {
  company: () => crmRequest("/company"),
  analytics: (days) => crmRequest("/analytics", { params: { days } }),
  team: () => crmRequest("/team"),
  savePerson: (id, body) => crmRequest(id ? `/team/${id}` : "/team", { method: id ? "PUT" : "POST", body }),
  removePerson: (id) => crmRequest(`/team/${id}`, { method: "DELETE" }),
  saveRole: (id, body) => crmRequest(id ? `/roles/${id}` : "/roles", { method: id ? "PUT" : "POST", body }),
  removeRole: (id) => crmRequest(`/roles/${id}`, { method: "DELETE" }),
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
