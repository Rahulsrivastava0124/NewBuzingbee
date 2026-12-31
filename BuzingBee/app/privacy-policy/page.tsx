import type { Metadata } from "next";
import Link from "next/link";
import LegalPage, { legalMetadata, type LegalSection } from "@/components/LegalPage";
import { SITE_CONFIG } from "@/lib/constants";

const PATH = "/privacy-policy";

export const metadata: Metadata = legalMetadata(
  "Privacy Policy",
  "How BuzingBee collects, uses, stores, and protects personal information shared through our website, forms, WhatsApp, payments, and services.",
  PATH,
);

const sections: LegalSection[] = [
  {
    id: "who-we-are",
    title: "Who we are",
    body: (
      <p>
        {SITE_CONFIG.name} is a digital marketing, development, and AI services
        agency based in {SITE_CONFIG.address}. We are responsible for the
        personal information described in this policy. We handle it in line
        with the Digital Personal Data Protection Act, 2023 and the Information
        Technology Act, 2000 of India.
      </p>
    ),
  },
  {
    id: "what-we-collect",
    title: "Information we collect",
    body: (
      <>
        <p><strong>Information you give us</strong></p>
        <ul>
          <li><strong>Enquiry and contact forms:</strong> your name, email address, phone number, company, the service you are interested in, budget, and your message.</li>
          <li><strong>Phone verification:</strong> your phone number and a one-time password (OTP) sent by WhatsApp or SMS to confirm the enquiry is genuine. OTPs expire shortly after they are issued.</li>
          <li><strong>WhatsApp:</strong> your number and the messages you send us on WhatsApp.</li>
          <li><strong>Clients:</strong> billing name, address, GST number, payment records, project materials, and any account access you share with us to deliver the work.</li>
        </ul>
        <p><strong>Information collected automatically</strong></p>
        <ul>
          <li><strong>Page-view statistics:</strong> the page you visit, your device type (mobile, tablet, or desktop), and the time of the visit. Your IP address is used to count unique visitors and to limit abuse, and is not used to build a profile of you.</li>
          <li><strong>Bot protection:</strong> our forms use Cloudflare Turnstile, which checks browser signals to tell people and bots apart.</li>
          <li><strong>Server logs:</strong> standard technical data such as IP address, browser type, and error details, kept for security and troubleshooting.</li>
        </ul>
        <p>
          We do not knowingly collect sensitive personal data such as financial
          account passwords, health data, or biometric data through this
          Website.
        </p>
      </>
    ),
  },
  {
    id: "crm",
    title: "Our CRM, WhatsApp, and Facebook leads",
    body: (
      <>
        <p>
          Businesses use our CRM (crm.buzingbee.com and its phone app) to
          manage their own leads and calls. For the information they keep
          there, the business decides what is collected and why, and we process
          it only to run the CRM for them. If a business contacted you through
          our CRM, please ask that business first; we will help it answer you.
        </p>
        <p><strong>What the CRM holds</strong></p>
        <ul>
          <li><strong>Leads:</strong> names, phone numbers, email addresses, notes, follow-ups, and other details the business adds.</li>
          <li><strong>Calls:</strong> call history, call recordings, and phone location, where the business has turned these on and the person using the app has given permission on their phone.</li>
          <li><strong>The business&apos;s team:</strong> names, contact details, leave, salary, and any staff documents the business uploads.</li>
        </ul>
        <p><strong>What we receive from Meta</strong></p>
        <p>
          A business can connect its own WhatsApp number and Facebook Pages
          through Meta&apos;s login window. Only after it does so, we receive:
        </p>
        <ul>
          <li><strong>WhatsApp:</strong> its business account and phone number details, its message templates, the messages sent and received through the CRM, and whether they were delivered or read.</li>
          <li><strong>Facebook and Instagram lead ads:</strong> the name of the Page and its lead forms, and the answers people submit in those forms, such as name, phone number, email, and replies to the business&apos;s questions.</li>
          <li><strong>Access keys</strong> from Meta that let the CRM do this. They are stored encrypted.</li>
        </ul>
        <p>
          We use information from Meta only to show leads and messages to that
          business, and to send the messages it asks for or sets up. We do not
          sell it, use it for our own advertising, or share it with other
          businesses. Messages also pass through Meta, under Meta&apos;s own terms
          and privacy policy.
        </p>
        <p>
          The business can disconnect WhatsApp or a Facebook Page in the CRM at
          any time. We then delete its access key and stop receiving new
          information. To delete what was already received, see{" "}
          <a href="#your-rights">Your rights and deleting your data</a>.
        </p>
      </>
    ),
  },
  {
    id: "how-we-use",
    title: "How we use your information",
    body: (
      <ul>
        <li>To reply to your enquiry, send quotes, and arrange calls.</li>
        <li>To deliver, invoice, and support the services you buy from us, including the CRM.</li>
        <li>To send a confirmation or thank-you message after you contact us.</li>
        <li>To keep the Website secure and prevent spam, fraud, and abuse.</li>
        <li>To understand which pages are useful and improve the Website.</li>
        <li>To meet legal, tax, and accounting obligations.</li>
      </ul>
    ),
  },
  {
    id: "legal-basis",
    title: "Why we are allowed to use it",
    body: (
      <p>
        We process your information because you gave consent by submitting a
        form or chatting with us, because we need it to perform a contract with
        you, or because the law requires it (for example, keeping invoices).
        You can withdraw consent at any time by contacting us; this does not
        affect processing already done.
      </p>
    ),
  },
  {
    id: "sharing",
    title: "Who we share it with",
    body: (
      <>
        <p>We do not sell or rent your personal information. We share it only with:</p>
        <ul>
          <li><strong>Service providers</strong> that help us run the business: cloud hosting, storage, and database providers, email delivery services, push notification services for our phone app, Meta for WhatsApp and lead ads that a business connects, WhatsApp/SMS messaging providers for OTPs, Cloudflare for bot protection, and Google Analytics and Microsoft Clarity for website analytics.</li>
          <li><strong>Payment providers</strong> such as PhonePe or other authorised payment gateways, and banks, when you pay an invoice. They process your payment details under their own security standards; we never see or store your card number, CVV, UPI PIN, or net-banking password.</li>
          <li><strong>Authorities</strong>, when required by law or to protect our rights or the safety of others.</li>
        </ul>
        <p>
          Some providers may store data on servers outside India. Where that
          happens, we use providers with appropriate safeguards and share only
          what they need.
        </p>
      </>
    ),
  },
  {
    id: "payments",
    title: "Payments and payment data",
    body: (
      <>
        <p>
          Online payments on {SITE_CONFIG.name} are processed by PhonePe and
          other RBI-authorised payment gateways. When you pay an invoice, you
          enter your card, UPI, or net-banking details directly on the payment
          gateway&apos;s secure, PCI-DSS compliant systems.
        </p>
        <ul>
          <li>We <strong>never see, collect, or store</strong> your card number, CVV, card expiry, UPI PIN, or net-banking password. These are handled only by the payment gateway and your bank.</li>
          <li>We store only what we need for accounting and support: your billing name and address, GST number (if any), the invoice number, the payment amount, the transaction reference or order ID returned by the gateway, and whether the payment succeeded or failed.</li>
          <li>The payment gateway processes your payment information under its own privacy policy and terms, and shares with us only the transaction result and reference, not your full payment credentials.</li>
          <li>Refunds and cancellations are handled under our <Link href="/refund-policy">Refund &amp; Cancellation Policy</Link>; refunds are returned to the original payment method through the same gateway.</li>
        </ul>
      </>
    ),
  },
  {
    id: "retention",
    title: "How long we keep it",
    body: (
      <ul>
        <li>Enquiries and lead records: up to 24 months after our last contact, unless you become a client.</li>
        <li>Client, billing, and payment transaction records (invoice number, amount, gateway reference): as long as required by Indian tax and accounting law (usually 8 years).</li>
        <li>Information in the CRM: for as long as the business uses the CRM. It is deleted within 60 days after the business leaves, or earlier if it asks us to.</li>
        <li>OTP codes: deleted automatically after they expire.</li>
        <li>Page-view statistics: kept in aggregated form.</li>
      </ul>
    ),
  },
  {
    id: "security",
    title: "How we protect it",
    body: (
      <p>
        We use HTTPS encryption, access controls, password hashing, encrypted
        storage of sensitive settings, and audit logs on our admin systems. No
        method of transmission or storage is completely secure, but we work to
        protect your data and will notify affected people and authorities of a
        personal data breach as required by law.
      </p>
    ),
  },
  {
    id: "your-rights",
    title: "Your rights and deleting your data",
    body: (
      <>
        <p>You can ask us to:</p>
        <ul>
          <li>Tell you what personal information we hold about you.</li>
          <li>Correct or update inaccurate information.</li>
          <li>Delete your information, where we are not required to keep it.</li>
          <li>Withdraw your consent and stop marketing messages.</li>
          <li>Nominate another person to exercise these rights on your behalf.</li>
        </ul>
        <p>
          Email <a href={`mailto:${SITE_CONFIG.email}`}>{SITE_CONFIG.email}</a>{" "}
          with your request. We will respond within 30 days. If you are not
          satisfied, you may complain to the Data Protection Board of India.
        </p>
        <p><strong>How to delete your data</strong></p>
        <ul>
          <li><strong>You sent us an enquiry or are our client:</strong> email the address above from your registered email, or include your phone number, with the subject &quot;Delete my data&quot;.</li>
          <li><strong>Your business uses our CRM:</strong> disconnect WhatsApp or your Facebook Page in the CRM, then email us with your company name. Tell us if you want everything deleted, or only what came from WhatsApp or Facebook.</li>
          <li><strong>You filled in a business&apos;s ad form or messaged it on WhatsApp:</strong> ask that business to delete your details. You can also email us with your phone number and the name of the business, and we will pass on your request.</li>
        </ul>
        <p>
          We confirm by email once it is done, within 30 days. We keep only
          what the law requires, such as invoices.
        </p>
      </>
    ),
  },
  {
    id: "cookies",
    title: "Cookies and local storage",
    body: (
      <>
        <p>
          We use a small number of cookies and browser storage items. See our{" "}
          <Link href="/cookie-policy">Cookie Policy</Link> for details.
        </p>
        <p>
          We use Google Analytics to count visits and see which pages and
          sources bring people to the Website. It uses first-party cookies, and
          Google receives this data; see{" "}
          <a href="https://policies.google.com/technologies/partner-sites" target="_blank" rel="noopener noreferrer">how Google uses data from sites that use its services</a>.
        </p>
        <p>
          We use Microsoft Clarity to see how visitors use the Website, through
          usage metrics, heatmaps, and session replay (clicks, scrolling, and
          pages viewed). This data is collected with first-party and
          third-party cookies, and we use it to improve the Website. Microsoft
          also receives this data; see the{" "}
          <a href="https://privacy.microsoft.com/privacystatement" target="_blank" rel="noopener noreferrer">Microsoft Privacy Statement</a>.
        </p>
      </>
    ),
  },
  {
    id: "children",
    title: "Children",
    body: (
      <p>
        Our services are meant for businesses and adults. We do not knowingly
        collect personal information from anyone under 18. If you believe a
        child has sent us their data, contact us and we will delete it.
      </p>
    ),
  },
  {
    id: "grievance",
    title: "Grievance officer",
    body: (
      <p>
        For any privacy concern or complaint, contact our Grievance Officer at{" "}
        <a href={`mailto:${SITE_CONFIG.email}`}>{SITE_CONFIG.email}</a> or{" "}
        <a href={`tel:${SITE_CONFIG.phoneTel}`}>{SITE_CONFIG.phone}</a>,{" "}
        {SITE_CONFIG.workingHours}. Our{" "}
        <Link href="/grievance-policy">Contact &amp; Grievance Policy</Link>{" "}
        explains how complaints are handled and how long we take to resolve them.
      </p>
    ),
  },
  {
    id: "changes",
    title: "Changes to this policy",
    body: (
      <p>
        We may update this policy as our services or the law change. The
        &quot;Last updated&quot; date shows the current version. For significant
        changes, we will place a notice on the Website.
      </p>
    ),
  },
];

export default function PrivacyPolicyPage() {
  return (
    <LegalPage
      title="Privacy Policy"
      lastUpdated="31 December 2026"
      currentHref={PATH}
      intro={
        <p>
          Your privacy matters to us. This policy explains what information we
          collect when you use our Website or CRM, or work with us, why we collect it,
          and the choices you have.
        </p>
      }
      sections={sections}
    />
  );
}
