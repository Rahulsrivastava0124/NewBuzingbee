import Link from "next/link";
import { SITE_CONFIG } from "@/lib/constants";

// Payment disclosure required by our payment gateway (PhonePe); shared by the
// Terms, Refund, Shipping and Grievance pages so the wording stays identical.
export default function PaymentDisclosure() {
  return (
    <ul>
      <li>
        Payments are collected directly by {SITE_CONFIG.name} for its own
        services.
      </li>
      <li>
        Payments may be processed through PhonePe or other authorised payment
        gateways.
      </li>
      <li>Clients receive payment confirmation and invoices.</li>
      <li>
        Project payments may be split into an advance and milestone-based
        payments.
      </li>
      <li>
        Refund eligibility depends on the agreed project scope and cancellation
        terms, as set out in our{" "}
        <Link href="/refund-policy">Refund &amp; Cancellation Policy</Link>.
      </li>
    </ul>
  );
}
