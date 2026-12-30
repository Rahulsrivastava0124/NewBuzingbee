// Shared types mirroring the backend /api/mobile responses.

export interface Admin {
  id: string;
  username: string;
  role: "super" | "admin" | "team";
  email?: string;
  showCrm?: boolean;
}

export interface Lead {
  _id: string;
  leadId: string;
  businessName: string;
  contactPerson: string;
  phone: string;
  email: string;
  services?: string[]; // values of the company's products list
  stage: string;
  temperature: "hot" | "warm" | "cold" | "not-qualified";
  nextFollowUpAt: string | null;
  owner?: { _id: string; username: string } | null;
  activities?: Activity[];
}

export interface Activity {
  _id: string;
  type: "call" | "message" | "email" | "conversation" | "meeting" | "note";
  note: string;
  at: string;
  byName: string;
}

export type CallDirection = "outbound" | "inbound" | "missed";

export interface CallRow {
  id: string;
  direction: CallDirection;
  phone: string;
  startedAt: string;
  durationSec: number;
  // Detected from the call log: connected | not-answered | missed | rejected | blocked
  result?: "connected" | "not-answered" | "missed" | "rejected" | "blocked";
  outcome: string;
  lead: { id: string; leadId: string; businessName: string } | null;
  recording: { id: string; ready: boolean } | null;
}

export interface Page<T> {
  nextCursor: string | null;
  items: T[];
}

export interface CallLogRow {
  sourceCallId: string;
  phone: string;
  direction: CallDirection;
  startedAt: string; // ISO
  durationSec: number;
  simId?: string;
}

// "Call this lead" assigned by a manager (GET /mobile/tasks).
export interface CallTask {
  id: string;
  status: "open" | "seen" | "done" | "cancelled";
  note: string;
  dueAt: string;
  outcome: string;
  createdAt: string;
  lead: { id: string; leadId: string; businessName: string; contactPerson: string; phone: string } | null;
  createdBy: { id: string; username: string } | null;
}
