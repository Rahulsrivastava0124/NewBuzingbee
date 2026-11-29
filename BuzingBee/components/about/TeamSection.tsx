"use client";

import { useEffect, useRef, useState } from "react";
import SectionHeading from "@/components/SectionHeading";
import Lanyard from "@/components/Lanyard/Lanyard";

// One swinging lanyard badge per person. The card images are built from each
// person's sketch photo (public/team/<slug>-sketch.webp) by scripts/build-team-badges.mjs
// (npm run badges:build) into public/lanyard/.
const team = [
  { slug: "rahul-kumar", name: "Rahul Kumar", role: "Development Head" },
  { slug: "ritik-modak", name: "Ritik Modak", role: "Business Strategy" },
  { slug: "anshu-kumar", name: "Anshu Kumar", role: "Marketing & Operations" },
];

// Automatic flips: one card at a time, left to right, then back again
const FLIP_EVERY_MS = 1800;

export default function TeamSection() {
  const listRef = useRef<HTMLUListElement>(null);
  // one counter per card; bumping it flips that card
  const [flips, setFlips] = useState(() => team.map(() => 0));
  const paused = useRef(false); // while the pointer is over the badges
  const visible = useRef(false);
  const [active, setActive] = useState(0); // card in view on the phone slider
  // On phones the badges sit in a swipe slider; dragging a badge would swallow the swipe,
  // so there they only sway and auto-flip
  const [isPhone, setIsPhone] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 767px)");
    const update = () => setIsPhone(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const list = listRef.current;
    if (!list) return;
    const io = new IntersectionObserver(([entry]) => {
      visible.current = entry.isIntersecting;
    });
    io.observe(list);
    let next = 0;
    const timer = window.setInterval(() => {
      if (!visible.current || paused.current || document.hidden) return;
      const i = next;
      next = (next + 1) % team.length;
      setFlips((cur) => cur.map((n, k) => (k === i ? n + 1 : n)));
    }, FLIP_EVERY_MS);
    return () => {
      window.clearInterval(timer);
      io.disconnect();
    };
  }, []);

  return (
    <section className="section-padding">
      <div className="container-max">
        <SectionHeading
          title="Our Team"
          subtitle="A cross-functional crew that thinks strategically, designs clearly, and ships fast."
        />
        {/* phones: a swipe slider (scroll-snap, edge to edge); md and up: three in a row */}
        <ul
          ref={listRef}
          className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-smooth px-[9%] [scrollbar-width:none] sm:-mx-6 [&::-webkit-scrollbar]:hidden md:mx-0 md:grid md:grid-cols-3 md:gap-2 md:overflow-visible md:px-0"
          onPointerEnter={() => (paused.current = true)}
          onPointerLeave={() => (paused.current = false)}
          onScroll={(e) => {
            const el = e.currentTarget;
            const item = el.firstElementChild as HTMLElement | null;
            if (!item) return;
            setActive(Math.round(el.scrollLeft / (item.offsetWidth + 12)));
          }}
        >
          {team.map((member, i) => (
            <li
              key={member.slug}
              className="flex w-[82%] shrink-0 snap-center flex-col items-center md:w-auto"
            >
              <div className="relative h-[480px] w-full sm:h-[540px]">
                {/* the strap fades in from the page colour instead of starting with a hard edge */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-0 z-10 h-10 bg-gradient-to-b from-paper to-transparent"
                />
                <Lanyard
                  frontImage={`/lanyard/card-front-${member.slug}.webp`}
                  backImage={`/lanyard/card-back-${member.slug}.webp`}
                  strapImage="/lanyard/band.png"
                  // card fills most of the area; calm sway so it hangs like a real badge
                  size={0.7}
                  strapLength={0.55}
                  breeze={0.12}
                  damping={0.7}
                  // no swing-in on load: the three badges start hanging still instead of all
                  // swinging the same way and clipping at the edges
                  intro={false}
                  flipKey={flips[i]}
                  interactive={!isPhone}
                  style={{ width: "100%", height: "100%" }}
                />
              </div>
              {/* names are on the cards; kept here for screen readers and search engines only */}
              <p className="sr-only">
                {member.name}, {member.role}
              </p>
            </li>
          ))}
        </ul>
        {/* slider dots (phones only) */}
        <div className="mt-4 flex justify-center gap-2 md:hidden">
          {team.map((member, i) => (
            <button
              key={member.slug}
              type="button"
              aria-label={`Show ${member.name}`}
              aria-current={active === i}
              onClick={() => {
                const item = listRef.current?.children[i] as HTMLElement | undefined;
                item?.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
              }}
              className={`h-2 rounded-full transition-all ${active === i ? "w-6 bg-[#fdb905]" : "w-2 bg-ink/20"}`}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
