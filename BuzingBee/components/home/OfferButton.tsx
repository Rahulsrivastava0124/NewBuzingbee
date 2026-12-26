"use client";

import { useRef, useState } from "react";
import { motion, useInView, useReducedMotion } from "framer-motion";
import { ArrowUpRight, Sparkle } from "lucide-react";
import RotatingText from "@/components/ui/rotating-text";

// one per card; all dark enough for white text
const COLORS = [
  "from-[#5b21d6] via-[#8b2be0] to-[#c81e7f]",
  "from-[#b4231f] via-[#be123c] to-[#9b1c8a]",
  "from-[#1d4ed8] via-[#4338ca] to-[#6d28d9]",
  "from-[#a21caf] via-[#be185d] to-[#c2410c]",
  "from-[#047857] via-[#0f766e] to-[#155e75]",
  "from-[#4c1d95] via-[#1e40af] to-[#0e7490]",
];

const pick = <T,>(list: readonly T[]) => list[Math.floor(Math.random() * list.length)];
/** How the next flip plays: when, which way the letters turn, and which letter goes first. */
const randomFlip = () => ({
  rotationInterval: 2200 + Math.random() * 2400,
  direction: pick(["up", "down"] as const),
  staggerFrom: pick(["first", "last", "center", "random"] as const),
});

/**
 * Service card button during an offer. The letters flip between the service and its offer, and the
 * whole button changes with them: yellow with dark text, then the card's own colour with white text.
 * Every flip is drawn at random, so no two buttons move together.
 */
export default function OfferButton({ cta, offer, index }: { cta: string; offer: string; index: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref);
  const reduce = useReducedMotion();
  const [flip, setFlip] = useState(randomFlip);
  const [onOffer, setOnOffer] = useState(false);

  return (
    <span
      ref={ref}
      className={`btn-honey relative mt-8 self-start font-semibold !transition-colors !duration-500 ${onOffer ? "!border-transparent !text-white" : ""}`}
    >
      {/* the offer's colour rises from the bottom as the letters turn */}
      <motion.span
        aria-hidden="true"
        className={`absolute -inset-px rounded-xl bg-gradient-to-r ${COLORS[index % COLORS.length]}`}
        initial={false}
        animate={{ clipPath: onOffer ? "inset(0% 0% 0% 0% round 12px)" : "inset(100% 0% 0% 0% round 12px)" }}
        transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1], delay: 0.15 }}
      />
      <span aria-hidden="true" className="offer-shine" />
      <Sparkle aria-hidden="true" className="offer-spark -right-2 -top-2 h-5 w-5" />
      <Sparkle aria-hidden="true" className="offer-spark -bottom-1.5 -left-1.5 h-3.5 w-3.5 [animation-delay:-0.8s]" />
      {/* the hidden copies hold the wider label's width, so the button never resizes;
          kerning is off because single letters cannot kern, which made it 2px wider */}
      <span className="relative inline-grid items-center [font-kerning:none] justify-items-center [&>*]:[grid-area:1/1]">
        <span aria-hidden="true" className="invisible">{cta}</span>
        <span aria-hidden="true" className="invisible">{offer}</span>
        <RotatingText
          texts={[cta, offer]}
          effect="flip"
          auto={inView && !reduce}
          {...flip}
          staggerDuration={0.022}
          onNext={(i) => {
            setOnOffer(i === 1);
            setFlip(randomFlip());
          }}
          // the old label turns away quickly as one piece while the new letters roll in over the same
          // spot: waiting for it left the button empty, letter by letter the two overlapped
          animatePresenceMode="sync"
          exit={{ rotateX: 90, opacity: 0, transformPerspective: 480, transition: { duration: 0.16, ease: "easeIn" } }}
          mainClassName="!grid justify-items-center [&>*]:[grid-area:1/1] [&>*]:!flex-nowrap"
        />
      </span>
      <ArrowUpRight className="relative h-5 w-5 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
    </span>
  );
}
