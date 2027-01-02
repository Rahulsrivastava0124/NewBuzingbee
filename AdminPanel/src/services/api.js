const normalizeApiBaseUrl = (value) => value?.replace(/\/$/, "");

// Each role has its own sign-in subdomain: super. / admin. / team.
// (buzingbee.com in production, *.localhost in development). On any other
// host (e.g. plain localhost) there is no portal and every role may sign in.
const PORTALS = ["super", "admin", "team"];
const hostLabel = typeof window !== "undefined" ? window.location.hostname.split(".")[0] : "";
export const PORTAL = PORTALS.includes(hostLabel) ? hostLabel : null;
export const PORTAL_LABELS = { super: "Super admin", admin: "Admin", team: "Team" };
// What their role allows, as "row.action": hasAccess(me, "blogs.delete"). The list is
// Backend/utils/permissions.js; the server enforces it, this only decides what is shown.
export const hasAccess = (admin, permission) =>
  Boolean(admin) && (admin.role === "super" || admin.access?.[permission] === true);
// A telecaller: works in the phone app only. An admin who also takes calls counts as office
export const isTelecaller = (user) => user.role === "team" && Boolean(user.telecaller?.enabled);

// Where a role signs in, on the current domain: team -> team.buzingbee.com
export const portalHost = (role) => {
  if (typeof window === "undefined") return "";
  const { hostname, port } = window.location;
  const domain = PORTAL ? hostname.split(".").slice(1).join(".") : "buzingbee.com";
  return `${role}.${domain}${PORTAL && port ? `:${port}` : ""}`;
};

const resolveApiBaseUrl = () => {
  const envApiBaseUrl = normalizeApiBaseUrl(import.meta.env.VITE_API_BASE_URL);

  if (envApiBaseUrl) {
    return envApiBaseUrl;
  }

  if (typeof window !== "undefined") {
    const { hostname } = window.location;

    if (/^(super|admin|team)\.buzingbee\.com$/.test(hostname)) {
      return "https://api.buzingbee.com/api";
    }

    if (hostname === "localhost" || hostname === "127.0.0.1") {
      return "http://localhost:3001/api";
    }
  }

  return "/api";
};

const API_BASE_URL = resolveApiBaseUrl();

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

const toFormData = (payload) => {
  const formData = new FormData();

  Object.entries(payload).forEach(([key, value]) => {
    // Skip undefined and null, but allow empty strings for specific fields
    if (value === undefined || value === null) return;

    // Skip empty strings except for: image (preserve existing URLs), scheduledAt (to clear scheduled), status (for status updates)
    if (
      value === "" &&
      key !== "image" &&
      key !== "scheduledAt" &&
      key !== "status"
    )
      return;

    if (key === "imageFile" && value instanceof File) {
      formData.append("image", value);
      return;
    }
    formData.append(key, value);
  });

  return formData;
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

// body: an object goes as JSON, FormData as it is. Empty params are left out. as "blob": a private file,
// which needs the sign-in header (a plain link can't send it)
const request = async (path, { method = "GET", body, params, base = "", as = "json" } = {}) => {
  const query = params
    ? new URLSearchParams(Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== "")).toString()
    : "";
  const json = body && !(body instanceof FormData);
  const token = getAuthToken();
  const response = await fetch(`${API_BASE_URL}${base}${path}${query ? `?${query}` : ""}`, {
    method,
    headers: {
      ...(token && { Authorization: `Bearer ${token}` }),
      ...(json ? { "Content-Type": "application/json" } : {}),
    },
    body: json ? JSON.stringify(body) : body,
  });
  return as === "blob" && response.ok ? response.blob() : handleResponse(response);
};
const requestTo = (base) => (path, opts) => request(path, { ...opts, base });
// { file: File, kind: "..." } as an upload
const formOf = (fields) => {
  const body = new FormData();
  for (const [key, value] of Object.entries(fields)) if (value !== undefined) body.append(key, value);
  return body;
};
// A post with a picture chosen goes as an upload, else as JSON
const withImage = (data) => (data?.imageFile instanceof File ? toFormData(data) : data);

const adminRequest = requestTo("/admin");
const signIn = (path, body) => adminRequest(`/login${path}`, { method: "POST", body: { ...body, ...(PORTAL && { portal: PORTAL }) } });

// Admin API
export const adminAPI = {
  // WhatsApp OTP sign-in (code goes to the phone saved on the account)
  sendLoginOtp: (phone) => signIn("/otp/send", { phone }),
  verifyLoginOtp: (phone, code) => signIn("/otp/verify", { phone, code }),
  // Email code sign-in (code goes to the account's email address)
  sendEmailLoginOtp: (email) => signIn("/email/send", { email }),
  verifyEmailLoginOtp: (email, code) => signIn("/email/verify", { email, code }),

  // Activity / audit log
  getAuditLog: ({ page = 1, limit = 25, action } = {}) => adminRequest("/audit-log", { params: { page, limit, action } }),

  // Team members (for "managed by")
  listUsers: async () => (await adminRequest("/users")).admins || [],
  // The same without telecallers, who work in the phone app only: for finance, users and
  // permissions
  listOffice: async () => (await adminAPI.listUsers()).filter((u) => !isTelecaller(u)),

  getProfile: () => adminRequest("/profile"),
  // Bank/UPI details for the signed-in admin's personal-client invoices
  updatePayment: (body) => adminRequest("/profile/payment", { method: "PUT", body }),
  updateProfile: (body) => adminRequest("/profile", { method: "PUT", body }),

  // User management (super admin only on the server)
  createUser: (body) => adminRequest("/register", { method: "POST", body }),

  // Roles of this panel (super admin): { roles, menu } with menu the rows of the role screen
  roles: () => adminRequest("/roles"),
  saveRole: (id, body) => adminRequest(id ? `/roles/${id}` : "/roles", { method: id ? "PUT" : "POST", body }),
  removeRole: (id) => adminRequest(`/roles/${id}`, { method: "DELETE" }),

  // changes: { roleId }, or { permissions } of their own instead (null: back to the role's)
  updateUser: (id, body) => adminRequest(`/users/${id}`, { method: "PATCH", body }),

  // fields: { username?, email?, phone?, services? } — super admin: anyone; admin: team members only
  editUser: (id, body) => adminRequest(`/users/${id}`, { method: "PUT", body }),
  deleteUser: (id) => adminRequest(`/users/${id}`, { method: "DELETE" }),
};

// Service keys used by the website's enquiry forms (and the services a user handles)
export const SERVICE_LABELS = {
  "web-development": "Web Development",
  "mobile-app": "Mobile App",
  "ai-ml": "AI & ML",
  seo: "SEO",
  "social-media": "Social Media",
  ppc: "Google & Meta Ads",
  "email-marketing": "Email Marketing",
  branding: "Branding",
  ecommerce: "E-Commerce",
  other: "Other",
};

// Each website keeps its own blog; the admin works on one at a time
export const BLOG_SITES = [
  { value: "buzingbee", label: "BuzingBee" },
  { value: "hustlershive", label: "The Hustlers Hive" },
];
const BLOG_SITE_KEY = "adminBlogSite";

// The chosen website is per tab (sessionStorage), so switching it in one tab can't
// silently retarget another tab's requests; localStorage only seeds new tabs.
export const getBlogSite = () => {
  try {
    const saved = sessionStorage.getItem(BLOG_SITE_KEY) || localStorage.getItem(BLOG_SITE_KEY);
    return BLOG_SITES.some((s) => s.value === saved) ? saved : BLOG_SITES[0].value;
  } catch {
    return BLOG_SITES[0].value;
  }
};

export const setBlogSite = (site) => {
  try {
    sessionStorage.setItem(BLOG_SITE_KEY, site);
    localStorage.setItem(BLOG_SITE_KEY, site);
  } catch {
    /* storage unavailable: selection just won't persist */
  }
};

// Blog API
const blogRequest = requestTo("/blog");
export const blogAPI = {
  // Drafts and scheduled posts are only returned when the admin token is sent
  getAll: async (filters) => (await blogRequest("", { params: { site: getBlogSite(), ...filters } })).blogs || [],
  getById: async (id, { trackView } = {}) => (await blogRequest(`/${id}`, { params: { trackView } })).blog,
  create: async (data) => (await blogRequest("", { method: "POST", body: withImage({ ...data, site: getBlogSite() }) })).blog,
  update: async (id, data) => (await blogRequest(`/${id}`, { method: "PUT", body: withImage(data) })).blog,
  delete: (id) => blogRequest(`/${id}`, { method: "DELETE" }),
  getStats: () => blogRequest("/stats", { params: { site: getBlogSite() } }),
  // Daily views per post (last N days) for the blog graphs
  getViewsDaily: (days = 14) => blogRequest("/views/daily", { params: { days, site: getBlogSite() } }),
};

// Analytics API
const analyticsRequest = requestTo("/analytics");
export const analyticsAPI = {
  track: ({ page, device, location, website }) => analyticsRequest("/track", { method: "POST", body: { page, device, location, website } }),
  // the dashboard: totals and how they grew
  getHome: (website) => analyticsRequest("/home", { params: { website } }),
  // { widgets: keys in order, or null for the default; everyone: make it the default }
  saveWidgets: (body) => analyticsRequest("/home/widgets", { method: "PUT", body }),
  // the Analytics page: visitors and enquiries, with the same time before
  getSummary: ({ website, days }) => analyticsRequest("/summary", { params: { website, days } }),
  getOverview: ({ website, page, device, days = 7 } = {}) => analyticsRequest("/overview", { params: { website, page, device, days } }),
  getHourly: ({ website, hours = 24, startDate, endDate } = {}) =>
    analyticsRequest("/hourly", { params: { website, startDate, endDate, hours: startDate && endDate ? undefined : hours } }),
  getDetailed: ({ website, page, device, days = 7, limit = 100, skip = 0 } = {}) =>
    analyticsRequest("/detailed", { params: { website, page, device, days, limit, skip } }),
};

// Enquiry API
const enquiryRequest = requestTo("/enquiries");
export const enquiryAPI = {
  getAll: async (filters) => {
    const { enquiries = [], total = 0 } = await enquiryRequest("", { params: { site: getBlogSite(), ...filters } });
    return { enquiries, total };
  },
  // auto-marks as read
  getById: async (id) => (await enquiryRequest(`/${id}`)).enquiry,
  // Update status / admin notes
  update: async (id, body) => (await enquiryRequest(`/${id}`, { method: "PUT", body })).enquiry,
  delete: (id) => enquiryRequest(`/${id}`, { method: "DELETE" }),
  getStats: (site = getBlogSite()) => enquiryRequest("/stats", { params: { site } }),
};

// Case Study API
const caseStudyRequest = requestTo("/case-studies");
export const caseStudyAPI = {
  // Drafts are only returned when the admin token is sent
  getAll: async (params) => (await caseStudyRequest("", { params })).caseStudies || [],
  getById: async (id) => (await caseStudyRequest(`/${id}`)).caseStudy,
  create: async (data) => (await caseStudyRequest("", { method: "POST", body: withImage(data) })).caseStudy,
  update: async (id, data) => (await caseStudyRequest(`/${id}`, { method: "PUT", body: withImage(data) })).caseStudy,
  delete: (id) => caseStudyRequest(`/${id}`, { method: "DELETE" }),
  getStats: () => caseStudyRequest("/stats"),
};

// Settings API (company details, SMTP)
const settingsRequest = requestTo("/settings");

export const settingsAPI = {
  get: () => settingsRequest(""),
  getBrand: async () => handleResponse(await fetch(`${API_BASE_URL}/settings/brand`)),
  // The logo's bytes through the API (R2 blocks other sites from reading it), for PDFs
  getLogoBlob: async () => {
    const response = await fetch(`${API_BASE_URL}/settings/brand/logo`);
    return response.ok ? response.blob() : null;
  },
  saveCompany: (body) => settingsRequest("/company", { method: "PUT", body }),
  saveSmtp: (body) => settingsRequest("/smtp", { method: "PUT", body }),
  uploadLogo: (file) => settingsRequest("/company/logo", { method: "POST", body: formOf({ logo: file }) }),
  removeLogo: () => settingsRequest("/company/logo", { method: "DELETE" }),
  testSmtp: (body) => settingsRequest("/smtp/test", { method: "POST", body }),
  // WhatsApp messages: on/off, template WID and its number per message (super admin)
  getWhatsApp: () => settingsRequest("/whatsapp"),
  saveWhatsApp: (body) => settingsRequest("/whatsapp", { method: "PUT", body }),
  // sample message to a number (default: your own), with the typed or saved WID
  testWhatsApp: (body) => settingsRequest("/whatsapp/test", { method: "POST", body }),
};

// Finance API (clients, invoices, payments, expenses, wallet ledger)
const financeRequest = requestTo("/finance");

export const financeAPI = {
  summary: (months) => financeRequest("/summary", { params: { months } }),
  notifications: (params) => financeRequest("/notifications", { params }),

  clients: {
    getAll: (params) => financeRequest("/clients", { params }),
    ledger: (id) => financeRequest(`/clients/${id}/ledger`),
    create: (body) => financeRequest("/clients", { method: "POST", body }),
    update: (id, body) =>
      financeRequest(`/clients/${id}`, { method: "PUT", body }),
    delete: (id) => financeRequest(`/clients/${id}`, { method: "DELETE" }),
    get: (id) => financeRequest(`/clients/${id}`),
    // Documents (agreement, proposal, image, other). Viewing returns a Blob, since
    // the file is private and needs the sign-in header
    uploadDocument: (id, file, kind) => financeRequest(`/clients/${id}/documents`, { method: "POST", body: formOf({ kind, file }) }),
    getDocument: (id, docId) => financeRequest(`/clients/${id}/documents/${docId}`, { as: "blob" }),
    removeDocument: (id, docId) => financeRequest(`/clients/${id}/documents/${docId}`, { method: "DELETE" }),
  },

  // master list of services for invoice line items (only the super admin edits it)
  services: {
    list: (params) => financeRequest("/services", { params }),
    create: (body) => financeRequest("/services", { method: "POST", body }),
    update: (id, body) => financeRequest(`/services/${id}`, { method: "PUT", body }),
    remove: (id) => financeRequest(`/services/${id}`, { method: "DELETE" }),
  },

  invoices: {
    getAll: (params) => financeRequest("/invoices", { params }),
    getById: (id) => financeRequest(`/invoices/${id}`),
    create: (body) => financeRequest("/invoices", { method: "POST", body }),
    update: (id, body) =>
      financeRequest(`/invoices/${id}`, { method: "PUT", body }),
    delete: (id) => financeRequest(`/invoices/${id}`, { method: "DELETE" }),
    // no more monthly / yearly invoices after this one
    stopRepeat: (id) => financeRequest(`/invoices/${id}/stop-repeat`, { method: "POST" }),
    addPayment: (id, body) =>
      financeRequest(`/invoices/${id}/payments`, { method: "POST", body }),
    // Sends the invoice PDF (a Blob made in the panel) to the client on WhatsApp;
    // with a payment id it goes as the receipt for that payment
    sendWhatsApp: (id, pdf, fileName, payment) =>
      financeRequest(`/invoices/${id}/whatsapp`, {
        method: "POST",
        body: formOf({ payment: payment || undefined, file: new File([pdf], fileName, { type: pdf.type }) }),
      }),
  },

  payments: {
    delete: (id) => financeRequest(`/payments/${id}`, { method: "DELETE" }),
  },

  expenses: {
    getAll: (params) => financeRequest("/expenses", { params }),
    create: (body) => financeRequest("/expenses", { method: "POST", body }),
    update: (id, body) =>
      financeRequest(`/expenses/${id}`, { method: "PUT", body }),
    delete: (id) => financeRequest(`/expenses/${id}`, { method: "DELETE" }),
    // Super admin only; approving takes the expense out of its wallet
    approve: (id) => financeRequest(`/expenses/${id}/approve`, { method: "POST" }),
    reject: (id) => financeRequest(`/expenses/${id}/reject`, { method: "POST" }),
    // Owner withdraws a pending expense
    cancel: (id) => financeRequest(`/expenses/${id}/cancel`, { method: "POST" }),
    // Invoice file (PDF or photo). Viewing returns a Blob, since the file is
    // private and needs the sign-in header (a plain link can't send it)
    uploadInvoice: (id, file) => financeRequest(`/expenses/${id}/invoice`, { method: "POST", body: formOf({ invoice: file }) }),
    getInvoice: (id) => financeRequest(`/expenses/${id}/invoice`, { as: "blob" }),
    removeInvoice: (id) => financeRequest(`/expenses/${id}/invoice`, { method: "DELETE" }),
  },

  // Per-person expense wallets (list + pay are super admin only)
  expenseWallets: {
    getAll: () => financeRequest("/expense-wallets"),
    mine: () => financeRequest("/expense-wallets/me"),
    pay: (id, body) => financeRequest(`/expense-wallets/${id}/pay`, { method: "POST", body }),
  },

  loans: {
    getAll: (params) => financeRequest("/loans", { params }),
    create: (body) => financeRequest("/loans", { method: "POST", body }),
    update: (id, body) => financeRequest(`/loans/${id}`, { method: "PUT", body }),
    delete: (id) => financeRequest(`/loans/${id}`, { method: "DELETE" }),
    addRepayment: (id, body) =>
      financeRequest(`/loans/${id}/repayments`, { method: "POST", body }),
    deleteRepayment: (id, repaymentId) =>
      financeRequest(`/loans/${id}/repayments/${repaymentId}`, { method: "DELETE" }),
  },

  wallet: {
    getLedger: (params) => financeRequest("/wallet", { params }),
    addEntry: (body) => financeRequest("/wallet", { method: "POST", body }),
    deleteEntry: (id) => financeRequest(`/wallet/${id}`, { method: "DELETE" }),
  },
};

// The companies using the CRM (../CRM): their plans and bills. Super admin only.
const companyRequest = requestTo("/companies");
export const companyAPI = {
  list: () => companyRequest(""),
  // calls and new leads for each day, of every company or of one
  use: (days, company) => companyRequest(`/use?days=${days}${company ? `&company=${company}` : ""}`),
  get: (id) => companyRequest(`/${id}`),
  create: (body) => companyRequest("", { method: "POST", body }),
  update: (id, body) => companyRequest(`/${id}`, { method: "PATCH", body }),
  uploadLogo: (id, file) => companyRequest(`/${id}/logo`, { method: "POST", body: formOf({ logo: file }) }),
  removeLogo: (id) => companyRequest(`/${id}/logo`, { method: "DELETE" }),
  fillExamples: (id) => companyRequest(`/${id}/examples`, { method: "POST" }),
  quote: (body) => companyRequest("/quote", { method: "POST", body }),
  purchase: (id, body) => companyRequest(`/${id}/purchase`, { method: "POST", body }),
  extendTrial: (id, days) => companyRequest(`/${id}/trial`, { method: "POST", body: { days } }),
  markPaid: (id, billId, body) => companyRequest(`/${id}/bills/${billId}/paid`, { method: "POST", body }),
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
