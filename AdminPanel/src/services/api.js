const normalizeApiBaseUrl = (value) => value?.replace(/\/$/, "");

// Each role has its own sign-in subdomain: super. / admin. / team.
// (buzingbee.com in production, *.localhost in development). On any other
// host (e.g. plain localhost) there is no portal and every role may sign in.
// crm. is the sales CRM on its own: anyone with CRM access signs in there.
const PORTALS = ["super", "admin", "team", "crm"];
const hostLabel = typeof window !== "undefined" ? window.location.hostname.split(".")[0] : "";
export const PORTAL = PORTALS.includes(hostLabel) ? hostLabel : null;
export const IS_CRM_PORTAL = PORTAL === "crm";
export const PORTAL_LABELS = { super: "Super admin", admin: "Admin", team: "Team", crm: "CRM" };
// The super admin always; everyone else as the super admin set it (worked out by the server)
export const canUseCrm = (admin) => Boolean(admin) && (admin.role === "super" || admin.access?.crm === true);
// What their role allows, as "row.action": hasAccess(me, "leads.delete"). The list is
// Backend/utils/permissions.js; the server enforces it, this only decides what is shown.
export const hasAccess = (admin, permission) =>
  Boolean(admin) && (admin.role === "super" || admin.access?.[permission] === true);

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

    if (/^(super|admin|team|crm)\.buzingbee\.com$/.test(hostname)) {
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

const adminRequest = (path, opts) => leadRequest(path, { ...opts, base: "/admin" });

// Admin API
export const adminAPI = {
  // WhatsApp OTP sign-in (code goes to the phone saved on the account)
  sendLoginOtp: async (phone) => {
    const response = await fetch(`${API_BASE_URL}/admin/login/otp/send`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phone, ...(PORTAL && { portal: PORTAL }) }),
    });
    return handleResponse(response);
  },
  verifyLoginOtp: async (phone, code) => {
    const response = await fetch(`${API_BASE_URL}/admin/login/otp/verify`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phone, code, ...(PORTAL && { portal: PORTAL }) }),
    });
    return handleResponse(response);
  },

  // Email code sign-in (code goes to the account's email address)
  sendEmailLoginOtp: async (email) => {
    const response = await fetch(`${API_BASE_URL}/admin/login/email/send`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, ...(PORTAL && { portal: PORTAL }) }),
    });
    return handleResponse(response);
  },
  verifyEmailLoginOtp: async (email, code) => {
    const response = await fetch(`${API_BASE_URL}/admin/login/email/verify`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, code, ...(PORTAL && { portal: PORTAL }) }),
    });
    return handleResponse(response);
  },

  // Activity / audit log
  getAuditLog: async ({ page = 1, limit = 25, action = "" } = {}) => {
    const params = new URLSearchParams({ page, limit });
    if (action) params.set("action", action);
    const response = await fetch(`${API_BASE_URL}/admin/audit-log?${params}`, {
      headers: { Authorization: `Bearer ${getAuthToken()}` },
    });
    return handleResponse(response);
  },

  // Team members (for "managed by")
  listUsers: async () => {
    const response = await fetch(`${API_BASE_URL}/admin/users`, {
      headers: { Authorization: `Bearer ${getAuthToken()}` },
    });
    const data = await handleResponse(response);
    return data.admins || [];
  },
  // The same without telecallers, who work in the phone app only: for finance, users and
  // permissions. Leads keep the full list, as telecallers are given leads
  listOffice: async () => (await adminAPI.listUsers()).filter((u) => !(u.role === "team" && u.telecaller?.enabled)),

  // Get admin profile
  getProfile: async () => {
    const response = await fetch(`${API_BASE_URL}/admin/profile`, {
      headers: {
        Authorization: `Bearer ${getAuthToken()}`,
      },
    });
    return handleResponse(response);
  },

  // Bank/UPI details for the signed-in admin's personal-client invoices
  updatePayment: async (data) => {
    const response = await fetch(`${API_BASE_URL}/admin/profile/payment`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${getAuthToken()}`,
      },
      body: JSON.stringify(data),
    });
    return handleResponse(response);
  },

  // Update admin profile
  updateProfile: async (data) => {
    const response = await fetch(`${API_BASE_URL}/admin/profile`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${getAuthToken()}`,
      },
      body: JSON.stringify(data),
    });
    return handleResponse(response);
  },

  // User management (super admin only on the server)
  createUser: async (payload) => {
    const response = await fetch(`${API_BASE_URL}/admin/register`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${getAuthToken()}`,
      },
      body: JSON.stringify(payload),
    });
    return handleResponse(response);
  },

  // Roles of this panel (super admin): { roles, menu } with menu the rows of the role screen
  roles: () => adminRequest("/roles"),
  saveRole: (id, body) => adminRequest(id ? `/roles/${id}` : "/roles", { method: id ? "PUT" : "POST", body }),
  removeRole: (id) => adminRequest(`/roles/${id}`, { method: "DELETE" }),

  // changes: { roleId }, or { permissions } of their own instead (null: back to the role's)
  updateUser: async (id, changes) => {
    const response = await fetch(`${API_BASE_URL}/admin/users/${id}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${getAuthToken()}`,
      },
      body: JSON.stringify(changes),
    });
    return handleResponse(response);
  },

  // fields: { username?, email?, phone?, services? } — super admin: anyone; admin: team members only
  editUser: async (id, fields) => {
    const response = await fetch(`${API_BASE_URL}/admin/users/${id}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${getAuthToken()}`,
      },
      body: JSON.stringify(fields),
    });
    return handleResponse(response);
  },

  deleteUser: async (id) => {
    const response = await fetch(`${API_BASE_URL}/admin/users/${id}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${getAuthToken()}` },
    });
    return handleResponse(response);
  },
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
export const blogAPI = {
  // Get all blogs
  getAll: async (filters = {}) => {
    const params = new URLSearchParams({ site: getBlogSite(), ...filters });
    const query = params.toString();

    // Drafts and scheduled posts are only returned when the admin token is sent
    const response = await fetch(
      `${API_BASE_URL}/blog${query ? `?${query}` : ""}`,
      { headers: { Authorization: `Bearer ${getAuthToken()}` } },
    );

    const data = await handleResponse(response);
    return data.blogs || [];
  },

  // Get single blog by ID
  getById: async (id, options = {}) => {
    const params = new URLSearchParams();
    if (options.trackView) params.set("trackView", "true");

    const suffix = params.toString() ? `?${params.toString()}` : "";

    let response = await fetch(`${API_BASE_URL}/blog/${id}${suffix}`, {
      headers: {
        Authorization: `Bearer ${getAuthToken()}`,
      },
    });

    if (response.status === 401 || response.status === 403) {
      response = await fetch(`${API_BASE_URL}/blog/${id}${suffix}`);
    }

    const data = await handleResponse(response);
    return data.blog;
  },

  // Create new blog
  create: async (rawData) => {
    const blogData = { ...rawData, site: getBlogSite() };
    const hasImageFile = blogData?.imageFile instanceof File;
    const response = await fetch(`${API_BASE_URL}/blog`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${getAuthToken()}`,
        ...(hasImageFile ? {} : { "Content-Type": "application/json" }),
      },
      body: hasImageFile ? toFormData(blogData) : JSON.stringify(blogData),
    });
    const data = await handleResponse(response);
    return data.blog;
  },

  // Update blog
  update: async (id, blogData) => {
    const hasImageFile = blogData?.imageFile instanceof File;
    const response = await fetch(`${API_BASE_URL}/blog/${id}`, {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${getAuthToken()}`,
        ...(hasImageFile ? {} : { "Content-Type": "application/json" }),
      },
      body: hasImageFile ? toFormData(blogData) : JSON.stringify(blogData),
    });
    const data = await handleResponse(response);
    return data.blog;
  },

  // Delete blog
  delete: async (id) => {
    const response = await fetch(`${API_BASE_URL}/blog/${id}`, {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${getAuthToken()}`,
      },
    });
    return handleResponse(response);
  },

  // Get blog statistics
  getStats: async () => {
    const response = await fetch(`${API_BASE_URL}/blog/stats?site=${getBlogSite()}`, {
      headers: {
        Authorization: `Bearer ${getAuthToken()}`,
      },
    });
    return handleResponse(response);
  },

  // Daily views per post (last N days) for the blog graphs
  getViewsDaily: async (days = 14) => {
    const response = await fetch(`${API_BASE_URL}/blog/views/daily?days=${days}&site=${getBlogSite()}`, {
      headers: { Authorization: `Bearer ${getAuthToken()}` },
    });
    return handleResponse(response);
  },

  // Upload blog image
  uploadImage: async (file) => {
    const formData = new FormData();
    formData.append("image", file);

    const response = await fetch(`${API_BASE_URL}/blog/upload-image`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${getAuthToken()}`,
      },
      body: formData,
    });

    const data = await handleResponse(response);
    return data.imageUrl;
  },
};

// Analytics API
export const analyticsAPI = {
  track: async ({ page, device, location, website }) => {
    const response = await fetch(`${API_BASE_URL}/analytics/track`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ page, device, location, website }),
    });
    return handleResponse(response);
  },

  // the dashboard: totals, how they grew, top services and the lead funnel
  getHome: async (website) => {
    const response = await fetch(`${API_BASE_URL}/analytics/home?${new URLSearchParams({ website })}`, {
      headers: { Authorization: `Bearer ${getAuthToken()}` },
    });
    return handleResponse(response);
  },

  // { widgets: keys in order, or null for the default; everyone: make it the default }
  saveWidgets: (body) => leadRequest("/home/widgets", { method: "PUT", body, base: "/analytics" }),

  // the Analytics page: visitors, enquiries and clients, with the same time before
  getSummary: async ({ website, days }) => {
    const response = await fetch(`${API_BASE_URL}/analytics/summary?${new URLSearchParams({ website, days })}`, {
      headers: { Authorization: `Bearer ${getAuthToken()}` },
    });
    return handleResponse(response);
  },

  getOverview: async ({ website, page, device, days = 7 } = {}) => {
    const params = new URLSearchParams();
    if (website) params.append("website", website);
    if (page) params.append("page", page);
    if (device) params.append("device", device);
    params.append("days", String(days));

    const response = await fetch(
      `${API_BASE_URL}/analytics/overview?${params.toString()}`,
      {
        headers: {
          Authorization: `Bearer ${getAuthToken()}`,
        },
      },
    );
    return handleResponse(response);
  },

  getHourly: async ({ website, hours = 24, startDate, endDate } = {}) => {
    const params = new URLSearchParams();
    if (website) params.append("website", website);
    if (startDate) params.append("startDate", String(startDate));
    if (endDate) params.append("endDate", String(endDate));
    if (!startDate || !endDate) {
      params.append("hours", String(hours));
    }

    const response = await fetch(
      `${API_BASE_URL}/analytics/hourly?${params.toString()}`,
      {
        headers: {
          Authorization: `Bearer ${getAuthToken()}`,
        },
      },
    );
    return handleResponse(response);
  },

  getDetailed: async ({
    website,
    page,
    device,
    days = 7,
    limit = 100,
    skip = 0,
  } = {}) => {
    const params = new URLSearchParams();
    if (website) params.append("website", website);
    if (page) params.append("page", page);
    if (device) params.append("device", device);
    params.append("days", String(days));
    params.append("limit", String(limit));
    params.append("skip", String(skip));

    const response = await fetch(
      `${API_BASE_URL}/analytics/detailed?${params.toString()}`,
      {
        headers: {
          Authorization: `Bearer ${getAuthToken()}`,
        },
      },
    );
    return handleResponse(response);
  },
};

// Enquiry API
export const enquiryAPI = {
  // Get all enquiries
  getAll: async (filters = {}) => {
    const params = new URLSearchParams({ site: getBlogSite(), ...filters });
    const query = params.toString();
    const response = await fetch(
      `${API_BASE_URL}/enquiries${query ? `?${query}` : ""}`,
      { headers: { Authorization: `Bearer ${getAuthToken()}` } },
    );
    const data = await handleResponse(response);
    return { enquiries: data.enquiries || [], total: data.total || 0 };
  },

  // Get single enquiry by ID (auto-marks as read)
  getById: async (id) => {
    const response = await fetch(`${API_BASE_URL}/enquiries/${id}`, {
      headers: { Authorization: `Bearer ${getAuthToken()}` },
    });
    const data = await handleResponse(response);
    return data.enquiry;
  },

  // Update status / admin notes
  update: async (id, payload) => {
    const response = await fetch(`${API_BASE_URL}/enquiries/${id}`, {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${getAuthToken()}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });
    const data = await handleResponse(response);
    return data.enquiry;
  },

  // Delete
  delete: async (id) => {
    const response = await fetch(`${API_BASE_URL}/enquiries/${id}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${getAuthToken()}` },
    });
    return handleResponse(response);
  },

  // Stats
  getStats: async (site = getBlogSite()) => {
    const response = await fetch(`${API_BASE_URL}/enquiries/stats?site=${site}`, {
      headers: { Authorization: `Bearer ${getAuthToken()}` },
    });
    return handleResponse(response);
  },
};

// Case Study API
export const caseStudyAPI = {
  // Get all case studies
  getAll: async (filters = {}) => {
    const params = new URLSearchParams(filters);
    const query = params.toString();
    // Drafts are only returned when the admin token is sent
    const response = await fetch(
      `${API_BASE_URL}/case-studies${query ? `?${query}` : ""}`,
      { headers: { Authorization: `Bearer ${getAuthToken()}` } },
    );
    const data = await handleResponse(response);
    return data.caseStudies || [];
  },

  // Get single case study by ID
  getById: async (id) => {
    const response = await fetch(`${API_BASE_URL}/case-studies/${id}`, {
      headers: { Authorization: `Bearer ${getAuthToken()}` },
    });
    const data = await handleResponse(response);
    return data.caseStudy;
  },

  // Create new case study
  create: async (data) => {
    const hasImageFile = data?.imageFile instanceof File;
    const response = await fetch(`${API_BASE_URL}/case-studies`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${getAuthToken()}`,
        ...(hasImageFile ? {} : { "Content-Type": "application/json" }),
      },
      body: hasImageFile ? toFormData(data) : JSON.stringify(data),
    });
    const res = await handleResponse(response);
    return res.caseStudy;
  },

  // Update case study
  update: async (id, data) => {
    const hasImageFile = data?.imageFile instanceof File;
    const response = await fetch(`${API_BASE_URL}/case-studies/${id}`, {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${getAuthToken()}`,
        ...(hasImageFile ? {} : { "Content-Type": "application/json" }),
      },
      body: hasImageFile ? toFormData(data) : JSON.stringify(data),
    });
    const res = await handleResponse(response);
    return res.caseStudy;
  },

  // Delete case study
  delete: async (id) => {
    const response = await fetch(`${API_BASE_URL}/case-studies/${id}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${getAuthToken()}` },
    });
    return handleResponse(response);
  },

  // Get stats
  getStats: async () => {
    const response = await fetch(`${API_BASE_URL}/case-studies/stats`, {
      headers: { Authorization: `Bearer ${getAuthToken()}` },
    });
    return handleResponse(response);
  },
};

// Settings API (company details, SMTP)
const settingsRequest = async (path, { method = "GET", body } = {}) => {
  const response = await fetch(`${API_BASE_URL}/settings${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${getAuthToken()}`,
      ...(body ? { "Content-Type": "application/json" } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  return handleResponse(response);
};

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
  uploadLogo: async (file) => {
    const formData = new FormData();
    formData.append("logo", file);
    const response = await fetch(`${API_BASE_URL}/settings/company/logo`, {
      method: "POST",
      headers: { Authorization: `Bearer ${getAuthToken()}` },
      body: formData,
    });
    return handleResponse(response);
  },
  removeLogo: () => settingsRequest("/company/logo", { method: "DELETE" }),
  testSmtp: (body) => settingsRequest("/smtp/test", { method: "POST", body }),
  // WhatsApp messages: on/off, template WID and its number per message (super admin)
  getWhatsApp: () => settingsRequest("/whatsapp"),
  saveWhatsApp: (body) => settingsRequest("/whatsapp", { method: "PUT", body }),
  // sample message to a number (default: your own), with the typed or saved WID
  testWhatsApp: (body) => settingsRequest("/whatsapp/test", { method: "POST", body }),
};

// Finance API (clients, invoices, payments, expenses, wallet ledger)
const financeRequest = async (path, { method = "GET", body, params } = {}) => {
  const query = params
    ? new URLSearchParams(
        Object.entries(params).filter(
          ([, v]) => v !== undefined && v !== null && v !== "",
        ),
      ).toString()
    : "";
  const response = await fetch(
    `${API_BASE_URL}/finance${path}${query ? `?${query}` : ""}`,
    {
      method,
      headers: {
        Authorization: `Bearer ${getAuthToken()}`,
        ...(body ? { "Content-Type": "application/json" } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    },
  );
  return handleResponse(response);
};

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
    uploadDocument: async (id, file, kind) => {
      const formData = new FormData();
      formData.append("kind", kind);
      formData.append("file", file);
      const response = await fetch(`${API_BASE_URL}/finance/clients/${id}/documents`, {
        method: "POST",
        headers: { Authorization: `Bearer ${getAuthToken()}` },
        body: formData,
      });
      return handleResponse(response);
    },
    getDocument: async (id, docId) => {
      const response = await fetch(`${API_BASE_URL}/finance/clients/${id}/documents/${docId}`, {
        headers: { Authorization: `Bearer ${getAuthToken()}` },
      });
      if (!response.ok) await handleResponse(response); // throws with the server's message
      return response.blob();
    },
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
    sendWhatsApp: async (id, pdf, fileName, payment) => {
      const formData = new FormData();
      if (payment) formData.append("payment", payment);
      formData.append("file", pdf, fileName);
      const response = await fetch(`${API_BASE_URL}/finance/invoices/${id}/whatsapp`, {
        method: "POST",
        headers: { Authorization: `Bearer ${getAuthToken()}` },
        body: formData,
      });
      return handleResponse(response);
    },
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
    uploadInvoice: async (id, file) => {
      const formData = new FormData();
      formData.append("invoice", file);
      const response = await fetch(`${API_BASE_URL}/finance/expenses/${id}/invoice`, {
        method: "POST",
        headers: { Authorization: `Bearer ${getAuthToken()}` },
        body: formData,
      });
      return handleResponse(response);
    },
    getInvoice: async (id) => {
      const response = await fetch(`${API_BASE_URL}/finance/expenses/${id}/invoice`, {
        headers: { Authorization: `Bearer ${getAuthToken()}` },
      });
      if (!response.ok) await handleResponse(response); // throws with the server's message
      return response.blob();
    },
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

// Sales CRM (everyone with CRM access gets every lead)
const leadRequest = async (path, { method = "GET", body, params, base = "/leads", as = "json" } = {}) => {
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

export const leadAPI = {
  getAll: (params) => leadRequest("", { params }),
  getById: (id) => leadRequest(`/${id}`),
  create: (body) => leadRequest("", { method: "POST", body }),
  update: (id, body) => leadRequest(`/${id}`, { method: "PUT", body }),
  delete: (id) => leadRequest(`/${id}`, { method: "DELETE" }),
  addActivity: (id, body) => leadRequest(`/${id}/activities`, { method: "POST", body }),
  deleteActivity: (id, activityId) => leadRequest(`/${id}/activities/${activityId}`, { method: "DELETE" }),
  weekly: (params) => leadRequest("/stats/weekly", { params }),
  // rows: CSV rows as { "<column header>": "<cell>" }
  import: (rows) => leadRequest("/import", { method: "POST", body: { rows } }),
  bulk: (body) => leadRequest("/bulk", { method: "POST", body }),
  // master lists for the lead dropdowns: { sources, industries, lostReasons }, each [{ value, label }]
  options: () => leadRequest("/options"),
  saveOptions: (body) => leadRequest("/options", { method: "PUT", body }),
  // leads and calls of the last `days` (7, 30 or 84), and who made them
  analytics: (days) => leadRequest("/analytics", { params: { days }, base: "/crm" }),
};

// Calls captured by the field app (same CRM access rule; team sees only its own)
export const mobileAPI = {
  calls: (params) => leadRequest("/calls", { params, base: "/mobile" }),
  // ring a lead from the BuzingBee app on my own phone
  dial: (leadId) => leadRequest("/dial", { method: "POST", body: { leadId }, base: "/mobile" }),
  recordingUrl: (id) => leadRequest(`/recordings/${id}/url`, { base: "/mobile" }),
  // Managers: call tasks ("call this lead") for the field app
  leadTasks: (leadId) => leadRequest("/admin/tasks", { params: { leadId }, base: "/mobile" }),
  createTask: (body) => leadRequest("/admin/tasks", { method: "POST", body, base: "/mobile" }),
  cancelTask: (id) => leadRequest(`/admin/tasks/${id}/cancel`, { method: "POST", base: "/mobile" }),
  // Managers: field phones with their health status, and revoke/restore/delete
  devices: () => leadRequest("/admin/devices", { base: "/mobile" }),
  revokeDevice: (id) => leadRequest(`/admin/devices/${id}/revoke`, { method: "POST", base: "/mobile" }),
  restoreDevice: (id) => leadRequest(`/admin/devices/${id}/restore`, { method: "POST", base: "/mobile" }),
  deleteDevice: (id) => leadRequest(`/admin/devices/${id}`, { method: "DELETE", base: "/mobile" }),
  // Managers: telecallers (salary, incentive, allotted phone + SIM) with the month's numbers
  telecallers: (params) => leadRequest("/admin/telecallers", { params, base: "/mobile" }),
  telecaller: (id, params) => leadRequest(`/admin/telecallers/${id}`, { params, base: "/mobile" }),
  addLeave: (id, body) => leadRequest(`/admin/telecallers/${id}/leaves`, { method: "POST", body, base: "/mobile" }),
  removeLeave: (id, leaveId) =>
    leadRequest(`/admin/telecallers/${id}/leaves/${leaveId}`, { method: "DELETE", base: "/mobile" }),
  setLeaveStatus: (id, leaveId, status) =>
    leadRequest(`/admin/telecallers/${id}/leaves/${leaveId}`, { method: "PATCH", body: { status }, base: "/mobile" }),
  // Pay a finished month's salary: makes its salary slip
  paySalary: (id, month) => leadRequest(`/admin/telecallers/${id}/pay`, { method: "POST", body: { month }, base: "/mobile" }),
  // A telecaller's papers. Opening one returns a Blob: it is private and needs the sign-in header
  addTelecallerDocument: (id, kind, file) => {
    const body = new FormData();
    body.append("kind", kind);
    body.append("file", file);
    return leadRequest(`/admin/telecallers/${id}/documents`, { method: "POST", body, base: "/mobile" });
  },
  telecallerDocument: (id, docId) => leadRequest(`/admin/telecallers/${id}/documents/${docId}`, { base: "/mobile", as: "blob" }),
  removeTelecallerDocument: (id, docId) => leadRequest(`/admin/telecallers/${id}/documents/${docId}`, { method: "DELETE", base: "/mobile" }),
  createTelecaller: (body) => leadRequest("/admin/telecallers", { method: "POST", body, base: "/mobile" }),
  setTelecaller: (id, body) => leadRequest(`/admin/telecallers/${id}`, { method: "PUT", body, base: "/mobile" }),
  removeTelecaller: (id) => leadRequest(`/admin/telecallers/${id}`, { method: "DELETE", base: "/mobile" }),
};

// The companies using the CRM (../CRM): their plans and bills. Super admin only.
const companyRequest = (path, opts) => leadRequest(path, { ...opts, base: "/companies" });
export const companyAPI = {
  list: () => companyRequest(""),
  // calls and new leads for each day, of every company or of one
  use: (days, company) => companyRequest(`/use?days=${days}${company ? `&company=${company}` : ""}`),
  get: (id) => companyRequest(`/${id}`),
  create: (body) => companyRequest("", { method: "POST", body }),
  update: (id, body) => companyRequest(`/${id}`, { method: "PATCH", body }),
  uploadLogo: (id, file) => {
    const body = new FormData();
    body.append("logo", file);
    return companyRequest(`/${id}/logo`, { method: "POST", body });
  },
  removeLogo: (id) => companyRequest(`/${id}/logo`, { method: "DELETE" }),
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
