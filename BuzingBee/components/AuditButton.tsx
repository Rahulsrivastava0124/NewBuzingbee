"use client";

import type { ReactNode } from "react";
import { openAuditPopup } from "@/lib/audit-popup";

/* The site's enquiry button: opens the free-audit popup. For server components, or to name the
   `service` the visitor was reading about, which goes into the enquiry message. */
export default function AuditButton({ service, className, children }: { service?: string; className?: string; children?: ReactNode }) {
  return (
    <button type="button" onClick={() => openAuditPopup(service)} className={className}>
      Get Free Audit
      {children}
    </button>
  );
}
