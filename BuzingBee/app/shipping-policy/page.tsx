import type { Metadata } from "next";
import Link from "next/link";
import LegalPage, { legalMetadata, type LegalSection } from "@/components/LegalPage";
import { SITE_CONFIG } from "@/lib/constants";

const PATH = "/shipping-policy";

export const metadata: Metadata = legalMetadata(
  "Shipping & Delivery Policy",
  "BuzingBee sells digital services only. How and when websites, stores, marketing, and AI automation projects are delivered.",
  PATH,
);

const sections: LegalSection[] = [
  {
    id: "digital-only",
    title: "Digital services only",
    body: (
      <p>
        {SITE_CONFIG.name} provides digital services: digital marketing,
        website and Shopify development, AI and WhatsApp automation, SEO,
        advertising management, and related work. We do not sell or ship
        physical products, so no courier, shipping charges, or physical
        delivery address apply to any order.
      </p>
    ),
  },
  {
    id: "how-delivered",
    title: "How we deliver",
    body: (
      <ul>
        <li><strong>Websites and stores:</strong> published to your domain, hosting, or Shopify account, with admin access handed over to you.</li>
        <li><strong>Designs, creatives, and documents:</strong> shared by email or a shared drive link in the agreed file formats.</li>
        <li><strong>Automation and AI setups:</strong> configured inside your accounts (for example the WhatsApp Business API, CRM, or other tools) and demonstrated to you.</li>
        <li><strong>Marketing, SEO, and ads:</strong> carried out on your accounts and platforms, with reports sent by email or shared online.</li>
      </ul>
    ),
  },
  {
    id: "timelines",
    title: "Delivery timelines",
    body: (
      <>
        <p>
          Work starts after we receive the advance payment and the content,
          access, and approvals we need from you. The exact timeline for your
          project is set out in your proposal, quotation, or Project Agreement.
          As a general guide:
        </p>
        <ul>
          <li>Payment confirmation and invoice: sent on the same day the payment is received.</li>
          <li>Project kickoff: within 2–3 working days of the advance payment.</li>
          <li>Landing pages and small websites: about 1–3 weeks.</li>
          <li>Larger websites, Shopify stores, and custom builds: about 3–8 weeks, delivered in milestones.</li>
          <li>AI and WhatsApp automation setups: about 1–4 weeks, depending on the workflows involved.</li>
          <li>Monthly marketing, SEO, and ads plans: work starts within 3–5 working days and continues each month; reports are shared monthly.</li>
        </ul>
        <p>
          These are estimates, not guarantees. Delays in content, feedback,
          approvals, or payments, changes in scope, or third-party platform
          reviews (such as app store or ad account approvals) can move the
          delivery date. We will tell you as soon as we expect a delay.
        </p>
      </>
    ),
  },
  {
    id: "confirmation",
    title: "Delivery confirmation",
    body: (
      <p>
        We let you know by email or WhatsApp when each milestone or final
        deliverable is ready. A deliverable counts as delivered once it is
        shared with you or published live, and as accepted under our{" "}
        <Link href="/terms-and-conditions">Terms &amp; Conditions</Link>.
      </p>
    ),
  },
  {
    id: "not-received",
    title: "If you have not received a deliverable",
    body: (
      <p>
        If a deliverable is late or you cannot access it, write to{" "}
        <a href={`mailto:${SITE_CONFIG.email}`}>{SITE_CONFIG.email}</a> with
        your invoice number. We will reply within 2 working days. Refunds for
        undelivered work follow our{" "}
        <Link href="/refund-policy">Refund &amp; Cancellation Policy</Link>.
      </p>
    ),
  },
];

export default function ShippingPolicyPage() {
  return (
    <LegalPage
      title="Delivery Policy"
      lastUpdated="5 December 2026"
      currentHref={PATH}
      intro={
        <p>
          {SITE_CONFIG.name} sells digital services, not physical products.
          This policy explains how your project is delivered and how long it
          usually takes.
        </p>
      }
      sections={sections}
    />
  );
}
