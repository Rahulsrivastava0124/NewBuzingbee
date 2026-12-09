// Typed wrappers over the backend /api/mobile endpoints.
import { api } from "./client";
import type { Lead, CallRow, CallLogRow, CallTask } from "../types";

// ---- Devices ----
export const registerDevice = (body: {
  deviceId: string;
  model?: string;
  osVersion?: string;
  appVersion?: string;
  fcmToken?: string;
  mdmEnrolled?: boolean;
  signedIn?: boolean; // true right after an OTP sign-in: sets "last sign-in"
}) => api<{ success: true; device: { id: string; revoked: boolean; hasConsent: boolean } }>(
  "/mobile/devices/register",
  { method: "POST", body },
);

export const giveConsent = () =>
  api<{ success: true; consentRecordingAt: string }>("/mobile/devices/consent", {
    method: "POST",
    body: { accepted: true },
  });

// ---- Me ----
// Signed-in account (role decides whether the All/Mine leads toggle shows).
export const getProfile = () =>
  api<{
    success: true;
    admin: { _id: string; username: string; email?: string; phone?: string; role: "super" | "admin" | "team" };
  }>(
    "/admin/profile",
  );

// ---- Leads ----
export const listLeads = (params: { cursor?: string; limit?: number; followUp?: "due"; stage?: string; temperature?: string; q?: string; mine?: 1; from?: string; to?: string } = {}) => {
  const sp = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => v != null && v !== "" && sp.append(k, String(v)));
  const qs = sp.toString();
  return api<{ success: true; leads: Lead[]; nextCursor: string | null }>(`/mobile/leads${qs ? `?${qs}` : ""}`);
};

export const getLead = (id: string) =>
  api<{ success: true; lead: Lead }>(`/mobile/leads/${id}`);

export const createLead = (body: {
  businessName: string;
  contactPerson?: string;
  phone?: string;
  email?: string;
  source?: string;
}) => api<{ success: true; lead: Lead }>("/mobile/leads", { method: "POST", body });

export const logOutcome = (
  id: string,
  body: { outcome: string; note?: string; stage?: string; nextFollowUpAt?: string | null; callRecordId?: string },
) => api<{ success: true; lead: Lead }>(`/mobile/leads/${id}/outcome`, { method: "POST", body });

export const convertCallToLead = (body: {
  phone: string;
  callRecordId?: string;
  businessName?: string;
  contactPerson?: string;
}) => api<{ success: true; lead: Lead }>("/mobile/leads/from-call", { method: "POST", body });

// ---- Call tasks ----
// My open tasks; logging a call outcome for the lead closes them server-side.
export const listTasks = () => api<{ success: true; tasks: CallTask[] }>("/mobile/tasks");

export const ackTask = (id: string, status: "seen" | "done", outcome?: string) =>
  api<{ success: true; task: CallTask }>(`/mobile/tasks/${id}/ack`, { method: "POST", body: { status, outcome } });

// ---- Calls ----
export const syncCallLogs = (rows: CallLogRow[]) =>
  api<{ success: true; created: number; duplicates: number; matched: number; unmatched: number }>(
    "/mobile/call-logs",
    { method: "POST", body: { rows } },
  );

export const listCalls = (params: { cursor?: string; limit?: number; unmatched?: boolean; leadId?: string } = {}) => {
  const q = new URLSearchParams();
  if (params.cursor) q.append("cursor", params.cursor);
  if (params.limit) q.append("limit", String(params.limit));
  if (params.unmatched) q.append("unmatched", "1");
  else if (params.leadId) q.append("leadId", params.leadId);
  const qs = q.toString();
  return api<{ success: true; calls: CallRow[]; nextCursor: string | null }>(`/mobile/calls${qs ? `?${qs}` : ""}`);
};

// ---- Recordings ----
export const presignRecording = (body: { callRecordId: string; contentType: string; bytes: number }) =>
  api<{ success: true; key: string; url: string; expiresIn: number }>("/mobile/recordings/presign", {
    method: "POST",
    body,
  });

export const confirmRecording = (body: { callRecordId: string; key: string }) =>
  api<{ success: true; recordingId: string }>("/mobile/recordings/confirm", { method: "POST", body });

export const getRecordingUrl = (recordingId: string) =>
  api<{ success: true; url: string; expiresIn: number }>(`/mobile/recordings/${recordingId}/url`);
