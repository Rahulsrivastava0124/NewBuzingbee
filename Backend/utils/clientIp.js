// Express works it out from the proxies we trust (TRUST_PROXY in index.js). The raw X-Forwarded-For
// is not read: its first address is whatever the visitor wrote there
const getClientIP = (req) => req.ip || "unknown";

module.exports = { getClientIP };
