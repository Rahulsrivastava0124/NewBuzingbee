"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ClipboardList, Rocket, Search, TrendingUp } from "lucide-react";
import { HOME_PROCESS as phases } from "@/lib/home";
import { WRAP, SectionIntro } from "./shared";

gsap.registerPlugin(ScrollTrigger);

/*
 * 9. How It Works: a glowing honey path winds down the section and follows the scroll.
 * Its tip (a glowing dot) always sits at the same height on screen (TIP_LINE), so the line
 * grows exactly as fast as you scroll, loops included. Each step lights up when the tip
 * passes it, and dims again if you scroll back up.
 * Desktop: one winding path in a fixed-ratio box, steps placed on it.
 * Phones: a gentle vertical wave beside a plain list of steps.
 * Reduced motion / before JS: the whole path and every step show at once.
 * The steps are a normal ordered list, so the text reads the same without the drawing.
 */

// where on screen the tip of the line stays, as a share of the window height
const TIP_LINE = 0.6;

// desktop drawing space, stretched to fill the (shorter) box: a point at (x, y) sits at (x/W %, y/H %)
const W = 1000;
const H = 1400;
const DESKTOP_PATH =
  "M480 0 C480 110 720 110 660 230 C620 330 380 380 330 560 C290 680 510 720 560 640 C610 560 470 520 460 620 C450 740 640 760 660 900 C680 1030 430 1060 340 1220 C270 1340 480 1330 500 1400";

// where each step sits on the desktop path, and which side its text goes
const STOPS = [
  { x: 660, y: 230, side: "right", icon: Search },
  { x: 330, y: 560, side: "left", icon: ClipboardList },
  { x: 660, y: 900, side: "right", icon: Rocket },
  { x: 340, y: 1220, side: "left", icon: TrendingUp },
] as const;

// phones: a narrow wave the list sits beside (x = 20 is the centre of the step icons)
const MW = 40;
const MH = 1000;
const MOBILE_PATH = "M20 0 C34 60 34 140 20 200 S6 340 20 400 S34 540 20 600 S6 740 20 800 S34 940 20 1000";

const SAMPLES = 800;

/** Samples the path once: the length at each sample, and the lowest point reached so far. */
function samplePath(path: SVGPathElement) {
  const total = path.getTotalLength();
  const lengths: number[] = [];
  const reach: number[] = [];
  let lowest = -Infinity;
  for (let i = 0; i <= SAMPLES; i++) {
    const l = (i / SAMPLES) * total;
    lowest = Math.max(lowest, path.getPointAtLength(l).y);
    lengths.push(l);
    reach.push(lowest);
  }
  return { total, lengths, reach };
}

/** The drawn length at which the line first reaches height y (in drawing units). */
function lengthForY({ total, lengths, reach }: ReturnType<typeof samplePath>, y: number) {
  if (y <= reach[0]) return 0;
  const i = reach.findIndex((r) => r >= y);
  return i === -1 ? total : lengths[i];
}

/** The drawn length nearest the point (x, y), for placing steps on the line. */
function lengthAt(path: SVGPathElement, total: number, x: number, y: number) {
  let best = 0;
  let bestDist = Infinity;
  for (let i = 0; i <= SAMPLES; i++) {
    const l = (i / SAMPLES) * total;
    const p = path.getPointAtLength(l);
    const d = (p.x - x) ** 2 + (p.y - y) ** 2;
    if (d < bestDist) {
      bestDist = d;
      best = l;
    }
  }
  return best;
}

function Path({ d, width }: { d: string; width: number }) {
  return (
    <>
      {/* dim track: the whole route, faintly */}
      <path d={d} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth={width} strokeLinecap="round" />
      {/* glow and line, drawn as you scroll */}
      <path data-draw d={d} fill="none" stroke="#fdb905" strokeOpacity={0.45} strokeWidth={width * 2.5} strokeLinecap="round" filter="url(#how-glow)" />
      <path data-draw d={d} fill="none" stroke="#fdb905" strokeWidth={width} strokeLinecap="round" />
    </>
  );
}

export default function HowItWorks() {
  const listRef = useRef<HTMLOListElement>(null);
  const desktopRef = useRef<SVGSVGElement>(null);
  const mobileRef = useRef<SVGSVGElement>(null);
  const tipRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const list = listRef.current;
    const tip = tipRef.current;
    if (!list || !tip) return;
    const mm = gsap.matchMedia();
    mm.add(
      { desktop: "(min-width: 1024px)", motion: "(prefers-reduced-motion: no-preference)" },
      (ctx) => {
        const { desktop, motion } = ctx.conditions as { desktop: boolean; motion: boolean };
        if (!motion) return;
        const svg = desktop ? desktopRef.current : mobileRef.current;
        if (!svg) return;
        const vbW = desktop ? W : MW;
        const vbH = desktop ? H : MH;

        const paths = Array.from(svg.querySelectorAll<SVGPathElement>("[data-draw]"));
        const route = samplePath(paths[0]);
        const steps = Array.from(list.querySelectorAll<HTMLElement>("[data-step]"));
        let stepAt: number[] = [];

        // where along the line each step sits (phones: from the list layout, so redo on resize)
        const measureSteps = () => {
          stepAt = steps.map((step, i) => {
            if (desktop) return lengthAt(paths[0], route.total, STOPS[i].x, STOPS[i].y);
            const icon = step.querySelector<HTMLElement>("[data-icon]")!;
            const y = icon.getBoundingClientRect().top + icon.offsetHeight / 2 - svg.getBoundingClientRect().top;
            return lengthForY(route, (y / svg.getBoundingClientRect().height) * vbH);
          });
        };

        const drawn = { length: 0 };
        const render = () => {
          gsap.set(paths, { strokeDashoffset: route.total - drawn.length });
          const box = svg.getBoundingClientRect();
          const listBox = list.getBoundingClientRect();
          const p = paths[0].getPointAtLength(drawn.length);
          gsap.set(tip, {
            x: box.left - listBox.left + (p.x / vbW) * box.width,
            y: box.top - listBox.top + (p.y / vbH) * box.height,
            autoAlpha: drawn.length > 0 && drawn.length < route.total ? 1 : 0,
          });
          steps.forEach((step, i) => {
            step.dataset.active = String(drawn.length >= stepAt[i] - 2);
          });
        };

        // follow the scroll: the line reaches down to TIP_LINE on screen, eased a little
        const follow = () => {
          const box = svg.getBoundingClientRect();
          const y = ((window.innerHeight * TIP_LINE - box.top) / box.height) * vbH;
          gsap.to(drawn, { length: lengthForY(route, y), duration: 0.35, ease: "power2.out", overwrite: true, onUpdate: render });
        };

        gsap.set(paths, { strokeDasharray: route.total });
        measureSteps();
        render();
        follow();
        const st = ScrollTrigger.create({
          trigger: list,
          start: "top bottom",
          end: "bottom top",
          onUpdate: follow,
          onRefresh: () => {
            measureSteps();
            follow();
          },
        });

        return () => {
          st.kill();
          gsap.killTweensOf(drawn);
          steps.forEach((step) => delete step.dataset.active);
          gsap.set(tip, { autoAlpha: 0 });
        };
      },
    );
    return () => mm.revert();
  }, []);

  return (
    // always dark: `.dark` switches the colour variables for this section only
    <section aria-labelledby="how-heading" className="dark relative overflow-hidden bg-paper py-10 lg:py-12">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[480px] bg-[radial-gradient(ellipse_at_top,rgba(253,185,5,0.12),transparent_65%)]"
      />
      <div className={`${WRAP} relative`}>
        <SectionIntro
          id="how-heading"
          eyebrow="Working Process"
          title="How We Work With You"
          lead="Every project follows the same four steps, so you always know what we are doing and why."
        />

        <ol
          ref={listRef}
          className="relative mt-8 grid gap-12 lg:mx-auto lg:mt-10 lg:block lg:aspect-[1000/840] lg:max-w-[1100px]"
        >
          <svg ref={desktopRef} aria-hidden="true" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="absolute inset-0 hidden h-full w-full lg:block">
            <defs>
              <filter id="how-glow" x="-20%" y="-20%" width="140%" height="140%">
                <feGaussianBlur stdDeviation="8" />
              </filter>
            </defs>
            <Path d={DESKTOP_PATH} width={6} />
          </svg>
          <svg
            ref={mobileRef}
            aria-hidden="true"
            viewBox={`0 0 ${MW} ${MH}`}
            preserveAspectRatio="none"
            className="absolute left-1 top-0 h-full w-10 lg:hidden"
          >
            <Path d={MOBILE_PATH} width={3} />
          </svg>

          {/* the tip of the line: a glowing dot that rides along it as you scroll */}
          <span
            ref={tipRef}
            aria-hidden="true"
            className="pointer-events-none invisible absolute left-0 top-0 z-[5] -ml-2.5 -mt-2.5 h-5 w-5 rounded-full bg-white opacity-0 shadow-[0_0_0_4px_#fdb905,0_0_28px_10px_rgba(253,185,5,0.6)] lg:-ml-3 lg:-mt-3 lg:h-6 lg:w-6"
          />

          {phases.map((p, i) => {
            const stop = STOPS[i];
            const Icon = stop.icon;
            const right = stop.side === "right";
            return (
              <li
                key={p.step}
                data-step
                className="group relative z-10 pl-16 lg:absolute lg:left-[var(--x)] lg:top-[var(--y)] lg:pl-0"
                style={{ "--x": `${(stop.x / W) * 100}%`, "--y": `${(stop.y / H) * 100}%` } as React.CSSProperties}
              >
                {/* icon, centred on the line */}
                <span aria-hidden="true" className="absolute left-1 top-0 lg:left-0 lg:-translate-x-1/2 lg:-translate-y-1/2">
                  {/* soft pulse once the step is reached */}
                  <span className="absolute inset-0 rounded-full bg-[#fdb905]/40 opacity-0 group-data-[active=true]:animate-ping group-data-[active=true]:[animation-iteration-count:2]" />
                  <span
                    data-icon
                    className="relative flex h-10 w-10 items-center justify-center rounded-full border-2 border-[#fdb905] bg-[#fdb905] text-[#12141c] shadow-[0_0_30px_rgba(253,185,5,0.55)] ring-[6px] ring-paper transition-all duration-500 group-data-[active=false]:scale-90 group-data-[active=false]:border-white/15 group-data-[active=false]:bg-surface group-data-[active=false]:text-white/40 group-data-[active=false]:shadow-none lg:h-[72px] lg:w-[72px]"
                  >
                    <Icon className="h-5 w-5 lg:h-8 lg:w-8" strokeWidth={2} />
                  </span>
                </span>

                {/* text card beside the icon */}
                <div
                  className={`lg:absolute lg:top-0 lg:w-[250px] lg:-translate-y-1/2 xl:w-[280px] ${right ? "lg:left-12" : "lg:right-12"}`}
                >
                  <div
                    className={`rounded-2xl border border-white/10 bg-white/[0.04] p-5 backdrop-blur-sm transition-all duration-500 group-data-[active=true]:border-[#fdb905]/40 group-data-[active=true]:bg-white/[0.07] group-data-[active=false]:translate-y-3 group-data-[active=false]:opacity-30 ${
                      right ? "" : "lg:text-right"
                    }`}
                  >
                    <span className="inline-flex items-center rounded-full bg-[#fdb905]/15 px-3 py-1 text-[12px] font-bold tracking-[0.12em] text-[#fdb905]">
                      STEP {p.step}
                    </span>
                    <h3 className="mt-3 text-[20px] font-semibold text-ink lg:text-[22px]">{p.title}</h3>
                    <p className="mt-2 text-[15px] leading-relaxed text-slate">{p.description}</p>
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
