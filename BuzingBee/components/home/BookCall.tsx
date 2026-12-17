"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowLeft, CalendarDays, Check, CheckCircle2, ChevronLeft, ChevronRight, Clock, Globe, Mail, Phone } from "lucide-react";
import { FaWhatsapp } from "react-icons/fa6";
import { SITE_CONFIG } from "@/lib/constants";
import { AUDIT_POINTS } from "@/lib/home";
import AuditEnquiryForm, { useAuditEnquiry } from "@/components/AuditEnquiryForm";
import { WRAP, Reveal, SectionIntro } from "./shared";

/*
 * "Book your free audit call": our own scheduler (no Calendly), in the site theme.
 * Step 1: pick a day on the calendar, then a 30-minute slot. Step 2: the free-audit form;
 * the chosen time goes at the top of the enquiry message, and the team confirms it on
 * WhatsApp or email. Days and slots follow the working hours (Mon-Sat, 9 AM-7 PM IST);
 * there's no live availability feed, so a slot is a requested time, not a confirmed one.
 */

const TZ = "Asia/Kolkata";
const CALL_MINUTES = 30;
const OPEN_MIN = 9 * 60; // 9:00 AM
const CLOSE_MIN = 19 * 60; // 7:00 PM
const DAYS_AHEAD = 30;
const LEAD_MIN = 60; // today's slots start at least an hour from now
const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

// a calendar day, as a UTC-midnight timestamp so weekday and formatting don't drift by zone
type Day = number;
const dayOf = (y: number, m: number, d: number): Day => Date.UTC(y, m, d);
const parts = (day: Day) => {
  const t = new Date(day);
  return { y: t.getUTCFullYear(), m: t.getUTCMonth(), d: t.getUTCDate(), wd: t.getUTCDay() };
};
const addDays = (day: Day, n: number) => day + n * 86_400_000;
const isWorkday = (day: Day) => parts(day).wd !== 0; // Mon-Sat

// today and the minute of the day, in India time
function nowInIndia() {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: TZ,
      year: "numeric",
      month: "numeric",
      day: "numeric",
      hour: "numeric",
      minute: "numeric",
      hourCycle: "h23",
    })
      .formatToParts(new Date())
      .map((x) => [x.type, Number(x.value)]),
  );
  return { today: dayOf(p.year, p.month - 1, p.day), minute: p.hour * 60 + p.minute };
}

const fmtDay = (day: Day, opts: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("en-IN", { timeZone: "UTC", ...opts }).format(new Date(day));
const fmtTime = (min: number) => {
  const h = Math.floor(min / 60);
  return `${((h + 11) % 12) + 1}:${String(min % 60).padStart(2, "0")}${h < 12 ? "am" : "pm"}`;
};

function slotsFor(day: Day, now: { today: Day; minute: number }) {
  const out: number[] = [];
  for (let m = OPEN_MIN; m + CALL_MINUTES <= CLOSE_MIN; m += CALL_MINUTES) {
    if (day === now.today && m < now.minute + LEAD_MIN) continue;
    out.push(m);
  }
  return out;
}

type Step = "date" | "time" | "details";
const STEPS: { id: Step; label: string }[] = [
  { id: "date", label: "Date" },
  { id: "time", label: "Time" },
  { id: "details", label: "Your details" },
];

// progress across the three steps; finished steps can be clicked to go back
function Steps({ step, onGo }: { step: Step; onGo: (s: Step) => void }) {
  const at = STEPS.findIndex((s) => s.id === step);
  return (
    <ol className="flex items-center justify-center gap-2 sm:gap-3">
      {STEPS.map((s, i) => {
        const done = i < at;
        const current = i === at;
        return (
          <li key={s.id} className="flex items-center gap-2 sm:gap-3">
            {i > 0 && (
              <span aria-hidden="true" className="h-px w-6 bg-ink/15 sm:w-12">
                <motion.span
                  className="block h-full origin-left bg-[#fdb905]"
                  initial={false}
                  animate={{ scaleX: i <= at ? 1 : 0 }}
                  transition={{ duration: 0.35 }}
                />
              </span>
            )}
            <button
              type="button"
              disabled={!done}
              onClick={() => onGo(s.id)}
              aria-current={current ? "step" : undefined}
              className="flex items-center gap-2 text-[14px] font-semibold disabled:cursor-default"
            >
              <span
                className={`inline-flex h-8 w-8 items-center justify-center rounded-full text-[13px] transition-colors ${
                  current ? "bg-ink text-paper" : done ? "bg-[#fdb905] text-[#12141c]" : "bg-ink/5 text-slate"
                }`}
              >
                {done ? <Check aria-hidden="true" className="h-4 w-4" /> : i + 1}
              </span>
              <span className={`${current ? "text-ink" : "text-slate"} ${current ? "" : "hidden sm:inline"}`}>{s.label}</span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}

// round back arrow at the left end of the steps row
function BackButton({ onClick, label }: { onClick: () => void; label: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-ink/15 text-ink transition-colors hover:border-[#fdb905] hover:bg-[#fdb905]/10"
    >
      <ArrowLeft aria-hidden="true" className="h-5 w-5" />
    </button>
  );
}

// the day's times in one horizontal row: swipe or drag on touch, arrows on any screen
function TimeSlider({
  slots,
  selected,
  reduce,
  onPick,
}: {
  slots: number[];
  selected: number | null;
  reduce: boolean;
  onPick: (m: number) => void;
}) {
  const track = useRef<HTMLUListElement>(null);
  const [edge, setEdge] = useState({ start: true, end: false });

  const measure = () => {
    const el = track.current;
    if (!el) return;
    setEdge({ start: el.scrollLeft < 4, end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 4 });
  };
  useEffect(() => {
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [slots]);

  const slide = (dir: number) => {
    const el = track.current;
    if (el) el.scrollBy({ left: dir * el.clientWidth * 0.8, behavior: reduce ? "auto" : "smooth" });
  };

  const arrow =
    "inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-ink/15 text-ink transition-colors hover:border-[#fdb905] hover:bg-[#fdb905]/10 disabled:opacity-30 disabled:hover:border-ink/15 disabled:hover:bg-transparent";

  return (
    <div className="mt-6">
      <div className="flex items-center justify-between">
        <p className="text-[14px] text-slate">
          {slots.length} times available
        </p>
        <div className="flex gap-2">
          <button type="button" onClick={() => slide(-1)} disabled={edge.start} aria-label="Earlier times" className={arrow}>
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button type="button" onClick={() => slide(1)} disabled={edge.end} aria-label="Later times" className={arrow}>
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>
      </div>
      <ul
        ref={track}
        onScroll={measure}
        aria-label="Available times"
        className="mt-4 flex snap-x snap-mandatory gap-2.5 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {slots.map((m, i) => (
          <motion.li
            key={m}
            className="shrink-0 snap-start"
            initial={reduce ? false : { opacity: 0, x: 16 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.25, delay: reduce ? 0 : Math.min(i, 8) * 0.03 }}
          >
            <button
              type="button"
              aria-pressed={selected === m}
              onClick={() => onPick(m)}
              className={`h-12 w-[112px] rounded-xl border text-[15px] font-semibold transition-colors ${
                selected === m
                  ? "border-ink bg-ink text-paper"
                  : "border-[#fdb905]/60 text-ink hover:border-[#fdb905] hover:bg-[#fdb905]/10"
              }`}
            >
              {fmtTime(m)}
            </button>
          </motion.li>
        ))}
      </ul>
    </div>
  );
}

export default function BookCall() {
  const reduce = useReducedMotion();
  // "now" is read after mount, so the server and browser render the same HTML
  const [now, setNow] = useState<{ today: Day; minute: number } | null>(null);
  const [month, setMonth] = useState<{ y: number; m: number } | null>(null);
  const [day, setDay] = useState<Day | null>(null);
  const [slot, setSlot] = useState<number | null>(null);
  const [step, setStep] = useState<Step>("date");

  useEffect(() => {
    const n = nowInIndia();
    setNow(n);
    // no day is picked until the visitor chooses one; times show only after that
    const { y, m } = parts(n.today);
    setMonth({ y, m });
  }, []);

  // each step replaces the last; if the card's top has scrolled away (phones), bring it back
  const panelRef = useRef<HTMLDivElement>(null);
  const firstStep = useRef(true);
  useEffect(() => {
    if (firstStep.current) {
      firstStep.current = false;
      return;
    }
    const el = panelRef.current;
    if (el && el.getBoundingClientRect().top < 80) el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  }, [step, reduce]);

  const lastDay = now ? addDays(now.today, DAYS_AHEAD) : 0;
  const bookable = (d: Day) => !!now && d >= now.today && d <= lastDay && isWorkday(d) && slotsFor(d, now).length > 0;

  const grid = useMemo(() => {
    if (!month) return [];
    const first = dayOf(month.y, month.m, 1);
    const lead = (parts(first).wd + 6) % 7; // Monday-first
    const count = new Date(Date.UTC(month.y, month.m + 1, 0)).getUTCDate();
    return [...Array(lead).fill(null), ...Array.from({ length: count }, (_, i) => addDays(first, i))] as (Day | null)[];
  }, [month]);

  const slots = day !== null && now ? slotsFor(day, now) : [];
  const note =
    day !== null && slot !== null
      ? `Requested free audit call: ${fmtDay(day, { weekday: "long", day: "numeric", month: "long", year: "numeric" })} at ${fmtTime(slot)} IST (${CALL_MINUTES} min).`
      : undefined;
  const enquiry = useAuditEnquiry("book-call-section", note);

  const canPrev = !!now && !!month && (month.y > parts(now.today).y || month.m > parts(now.today).m);
  const canNext = !!now && !!month && dayOf(month.y, month.m + 1, 1) <= lastDay;
  const shiftMonth = (n: number) =>
    setMonth((cur) => {
      if (!cur) return cur;
      const t = parts(dayOf(cur.y, cur.m + n, 1));
      return { y: t.y, m: t.m };
    });

  const fade = {
    initial: reduce ? false : { opacity: 0, x: 24 },
    animate: { opacity: 1, x: 0 },
    exit: reduce ? undefined : { opacity: 0, x: -24 },
    transition: { duration: 0.3, ease: [0.22, 1, 0.36, 1] as const },
  };

  const contacts = [
    {
      icon: FaWhatsapp,
      label: "WhatsApp",
      href: `https://wa.me/${SITE_CONFIG.whatsapp}?text=${encodeURIComponent("Hi BuzingBee, I'd like a free audit.")}`,
      external: true,
    },
    { icon: Phone, label: SITE_CONFIG.phone, href: `tel:${SITE_CONFIG.phoneTel}` },
    { icon: Mail, label: SITE_CONFIG.email, href: `mailto:${SITE_CONFIG.email}` },
  ];

  return (
    <section id="book-call" aria-labelledby="book-call-heading" className="scroll-mt-20 bg-paper py-20 lg:py-28">
      <div className={WRAP}>
        <SectionIntro
          id="book-call-heading"
          eyebrow="Free Consultation"
          title="Not Getting Enough Customers Online?"
          lead="Book a free call. We will look at your website, ads and social media and tell you honestly what is holding you back. Pick a time that suits you."
        />

        <Reveal
          delay={0.1}
          className="mx-auto mt-10 grid max-w-[1060px] rounded-[28px] border border-ink/10 bg-surface shadow-[0_20px_50px_rgba(31,27,18,0.05)] lg:grid-cols-[380px_1fr]"
        >
          {/* left: the event, and the chosen time once picked */}
          <aside className="rounded-t-[28px] border-b border-ink/10 bg-comb/60 p-6 sm:p-8 lg:rounded-l-[28px] lg:rounded-tr-none lg:border-b-0 lg:border-r">
            {/* brand logo (decorative: the name is written just below); dark-mode version as in the navbar */}
            <img src="/buzingbee-logo-v2-88.webp" alt="" width={334} height={88} loading="lazy" className="h-10 w-auto dark:hidden" />
            <img src="/buzingbee-logo-v2-dark-88.webp" alt="" width={334} height={88} loading="lazy" className="hidden h-10 w-auto dark:block" />
            <p className="mt-5 text-[15px] font-medium text-slate">BuzingBee</p>
            <h3 className="mt-1 text-[26px] font-semibold leading-tight tracking-[-0.02em] text-ink">Free growth consultation</h3>

            <ul className="mt-5 space-y-2.5 text-[15px] font-medium text-slate">
              <li className="flex items-center gap-3">
                <Clock aria-hidden="true" className="h-5 w-5 shrink-0" />
                {CALL_MINUTES} min
              </li>
              <li className="flex items-start gap-3">
                <FaWhatsapp aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0" />
                Call on WhatsApp or phone; we confirm the time with you first
              </li>
              {day !== null && step !== "date" && (
                <li className="flex items-start gap-3 text-ink">
                  <CalendarDays aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0" />
                  {slot !== null && step === "details" ? `${fmtTime(slot)} - ${fmtTime(slot + CALL_MINUTES)}, ` : ""}
                  {fmtDay(day, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
                </li>
              )}
              <li className="flex items-center gap-3">
                <Globe aria-hidden="true" className="h-5 w-5 shrink-0" />
                India Standard Time (IST)
              </li>
            </ul>

            <p className="mt-6 border-t border-ink/10 pt-6 text-[14px] font-semibold uppercase tracking-[0.06em] text-ink">
              What we&apos;ll explore
            </p>
            <ul className="mt-3 space-y-2 text-[15px] text-slate">
              {AUDIT_POINTS.map((point) => (
                <li key={point} className="flex items-start gap-2.5">
                  <CheckCircle2 aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-[#c79100]" />
                  {point}
                </li>
              ))}
            </ul>
            <p className="mt-4 text-[14px] font-semibold text-ink">Free, with no obligation to sign up.</p>

            <ul className="mt-6 flex flex-wrap gap-2 border-t border-ink/10 pt-6">
              {contacts.map(({ icon: Icon, label, href, external }) => (
                <li key={href}>
                  <a
                    href={href}
                    {...(external ? { target: "_blank", rel: "noopener" } : {})}
                    className="inline-flex items-center gap-2 rounded-full border border-ink/15 px-3.5 py-1.5 text-[13px] font-medium text-ink transition-colors hover:border-[#fdb905] hover:bg-[#fdb905]/10"
                  >
                    <Icon aria-hidden="true" className="h-4 w-4" />
                    {label}
                  </a>
                </li>
              ))}
            </ul>
          </aside>

          {/* right: one step at a time: date, then time, then details */}
          <div ref={panelRef} className="min-w-0 scroll-mt-28 p-6 sm:p-8">
            {/* back arrow left, steps centred; the side columns keep them from overlapping */}
            <div className="grid grid-cols-[40px_1fr_40px] items-center gap-2">
              <div>
                {step === "time" && <BackButton onClick={() => setStep("date")} label="Back to date" />}
                {step === "details" && <BackButton onClick={() => setStep("time")} label="Back to time" />}
              </div>
              <Steps step={step} onGo={setStep} />
            </div>
            <AnimatePresence mode="wait" initial={false}>
              {step === "date" && (
                <motion.div key="date" {...fade} className="mx-auto mt-8 w-full max-w-[420px]">
                  <h3 className="text-center text-[22px] font-semibold text-ink">Select a date</h3>
                  <div className="mt-6">
              <div className="flex items-center justify-center gap-6">
                <button
                  type="button"
                  onClick={() => shiftMonth(-1)}
                  disabled={!canPrev}
                  aria-label="Previous month"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-full text-ink transition-colors hover:bg-[#fdb905]/15 disabled:opacity-30 disabled:hover:bg-transparent"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <p aria-live="polite" className="min-w-[150px] text-center text-[16px] font-medium text-ink">
                  {month ? fmtDay(dayOf(month.y, month.m, 1), { month: "long", year: "numeric" }) : " "}
                </p>
                <button
                  type="button"
                  onClick={() => shiftMonth(1)}
                  disabled={!canNext}
                  aria-label="Next month"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#fdb905]/15 text-ink transition-colors hover:bg-[#fdb905]/30 disabled:bg-transparent disabled:opacity-30"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              </div>

              <div className="mt-5 grid grid-cols-7 gap-x-1.5 gap-y-2.5 text-center sm:gap-x-2.5 sm:gap-y-3">
                {WEEKDAYS.map((w) => (
                  <span key={w} className="pb-2 text-[12px] font-semibold uppercase tracking-wide text-slate">
                    {w}
                  </span>
                ))}
                {grid.map((d, i) => {
                  if (d === null) return <span key={`b${i}`} />;
                  const ok = bookable(d);
                  const selected = d === day;
                  const isToday = now?.today === d;
                  return (
                    <span key={d} className="flex justify-center">
                      <button
                        type="button"
                        disabled={!ok}
                        aria-pressed={selected}
                        aria-label={fmtDay(d, { weekday: "long", day: "numeric", month: "long" }) + (ok ? "" : ", unavailable")}
                        onClick={() => {
                          setDay(d);
                          setSlot(null);
                          setStep("time");
                        }}
                        className={`relative inline-flex aspect-square w-full max-w-[44px] shrink-0 items-center justify-center rounded-full text-[15px] transition-colors ${
                          selected
                            ? "bg-[#fdb905] font-bold text-[#12141c]"
                            : ok
                              ? "bg-[#fdb905]/15 font-semibold text-ink hover:bg-[#fdb905]/35"
                              : "text-ink/30"
                        }`}
                      >
                        {parts(d).d}
                        {isToday && (
                          <span aria-hidden="true" className="absolute bottom-1.5 h-1 w-1 rounded-full bg-current" />
                        )}
                      </button>
                    </span>
                  );
                })}
              </div>

              <p className="mt-6 flex items-center gap-2 text-[14px] text-slate">
                <Globe aria-hidden="true" className="h-4 w-4" />
                India Standard Time (IST)
              </p>
                  </div>
                </motion.div>
              )}

              {step === "time" && day !== null && (
                <motion.div key="time" {...fade} className="mx-auto mt-8 w-full max-w-[600px]">
                  <h3 className="text-[22px] font-semibold text-ink">Select a time</h3>
                  <TimeSlider
                    slots={slots}
                    selected={slot}
                    reduce={!!reduce}
                    onPick={(m) => {
                      setSlot(m);
                      setStep("details");
                    }}
                  />
                </motion.div>
              )}

              {step === "details" && (
                <motion.div key="details" {...fade} className="mx-auto mt-8 w-full max-w-[600px]">
                  <AuditEnquiryForm
                    enquiry={enquiry}
                    id="book-call"
                    submitLabel="Request this time"
                    header={
                      <>
                        <h3 className="text-[22px] font-semibold text-ink">Enter your details</h3>
                        <p className="mt-1 text-[15px] text-slate">
                          We&apos;ll confirm your call on WhatsApp or email.
                        </p>
                      </>
                    }
                  />
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
