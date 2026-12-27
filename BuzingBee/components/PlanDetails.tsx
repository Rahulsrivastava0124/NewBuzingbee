"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { X } from "lucide-react";

type Props = {
  name: string;
  description: string;
  features: string[];
  price: number;
  period: "month" | "year";
  href: string;
  onClose: () => void;
};

/* Popup with everything in a website plan, on the homepage and /pricing. A native <dialog>, so Esc,
   focus and staying above the rest of the page come from the browser. Render it only while open. */
export default function PlanDetails({ name, description, features, price, period, href, onClose }: Props) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden"; // the page behind stays where it is
    return () => {
      document.body.style.overflow = overflow;
      dialog?.close();
    };
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby="plan-details-name"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => e.target === e.currentTarget && onClose()} // a click outside the box
      className="m-auto w-[calc(100%-2rem)] max-w-2xl overflow-hidden rounded-[20px] border border-border bg-card p-0 text-left shadow-2xl backdrop:bg-black/50 backdrop:backdrop-blur-sm"
    >
      <div className="flex max-h-[85vh] flex-col">
        <div className="flex shrink-0 items-start justify-between gap-4 border-b border-border px-6 py-5 md:px-8">
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-accent">Plan Details</p>
            <h2 id="plan-details-name" className="heading-sub">
              {name}
            </h2>
            <p className="mt-2 max-w-xl text-sm text-textMuted">{description}</p>
          </div>
          <button
            type="button"
            aria-label="Close plan details"
            onClick={onClose}
            className="rounded-full border border-border p-2 text-textMuted transition-colors hover:border-accent hover:text-accent"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <ul className="min-h-0 flex-1 space-y-4 overflow-y-auto px-6 py-6 md:px-8">
          {features.map((feature) => (
            <li key={feature} className="flex items-start gap-3">
              <span className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-accent" />
              <span className="text-sm leading-relaxed text-textBody md:text-base">{feature}</span>
            </li>
          ))}
        </ul>

        <div className="flex shrink-0 items-center justify-between gap-4 border-t border-border bg-bgSection/50 px-6 py-4 md:px-8">
          <p className="text-sm text-textMuted">
            Starts at
            <span className="block whitespace-nowrap text-textHeading">
              <span className="text-xl font-bold font-numeric">₹{price.toLocaleString("en-IN")}</span> / {period}
            </span>
          </p>
          <Link href={href} className="btn-primary shrink-0">
            Enquire Now
          </Link>
        </div>
      </div>
    </dialog>
  );
}
