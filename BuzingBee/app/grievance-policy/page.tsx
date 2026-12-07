import type { Metadata } from "next";
import Link from "next/link";
import LegalPage, { legalMetadata, type LegalSection } from "@/components/LegalPage";
import PaymentDisclosure from "@/components/PaymentDisclosure";
import { SITE_CONFIG } from "@/lib/constants";

const PATH = "/grievance-policy";

export const metadata: Metadata = legalMetadata(
  "Contact & Grievance Policy",
  "How to contact BuzingBee and how we handle complaints about our services, payments, refunds, and privacy.",
  PATH,
);

const sections: LegalSection[] = [
  {
    id: "contact",
    title: "Business contact details",
    body: (
      <ul>
        <li><strong>Business name:</strong> {SITE_CONFIG.name}</li>
        <li><strong>Address:</strong> {SITE_CONFIG.address}</li>
        <li><strong>Email:</strong> <a href={`mailto:${SITE_CONFIG.email}`}>{SITE_CONFIG.email}</a></li>
        <li><strong>Phone:</strong> <a href={`tel:${SITE_CONFIG.phoneTel}`}>{SITE_CONFIG.phone}</a></li>
        <li><strong>Working hours:</strong> {SITE_CONFIG.workingHours}</li>
        <li>Or use our <Link href="/contact">contact form</Link>.</li>
      </ul>
    ),
  },
  {
    id: "grievance-officer",
    title: "Grievance officer",
    body: (
      <ul>
        {/* PLACEHOLDER: the site has no grievance officer name yet */}
        <li><strong>Name:</strong> [Grievance Officer name: to be added]</li>
        <li><strong>Email:</strong> <a href={`mailto:${SITE_CONFIG.email}`}>{SITE_CONFIG.email}</a></li>
        <li><strong>Phone:</strong> <a href={`tel:${SITE_CONFIG.phoneTel}`}>{SITE_CONFIG.phone}</a></li>
      </ul>
    ),
  },
  {
    id: "how-to-complain",
    title: "How to raise a complaint",
    body: (
      <p>
        Email or call us with your name, phone number, invoice or project
        reference (if any), and a short description of the issue, with any
        screenshots or documents that help. Complaints can be about our
        services, deliverables, payments, refunds, or how we handle your
        personal information.
      </p>
    ),
  },
  {
    id: "resolution",
    title: "How we resolve complaints",
    body: (
      <ul>
        <li>We acknowledge your complaint within 48 hours (2 working days).</li>
        <li>We investigate and aim to resolve it within 15 working days, and keep you updated if it needs longer.</li>
        <li>If you are not satisfied with our answer, you can ask for it to be reviewed by the Grievance Officer, who will reply within 30 days of the original complaint.</li>
        <li>If the issue is still unresolved, you may approach the consumer forum or other authority available to you under Indian law.</li>
      </ul>
    ),
  },
  {
    id: "payments",
    title: "Payment and refund complaints",
    body: (
      <>
        <PaymentDisclosure />
        <p>
          For a failed or duplicate payment, share the transaction ID and the
          date of payment. Payments that failed but were debited are usually
          reversed by your bank or payment gateway within 5–7 working days; we
          will help you follow up if they are not.
        </p>
      </>
    ),
  },
];

export default function GrievancePolicyPage() {
  return (
    <LegalPage
      title="Contact & Grievance Policy"
      lastUpdated="5 December 2026"
      currentHref={PATH}
      intro={
        <p>
          How to reach {SITE_CONFIG.name}, and what happens when you raise a
          complaint with us.
        </p>
      }
      sections={sections}
    />
  );
}
