"use client";

import Image from "next/image";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import { INDUSTRIES } from "@/lib/home";
import { WRAP, SectionIntro, staggerList, riseItem } from "./shared";

/* 11. Industries We Serve: each sector links to the service that fits it best. */
export default function Industries() {
  const reduce = useReducedMotion();
  return (
    <section aria-labelledby="industries-heading" className="bg-paper py-10 lg:py-12">
      <div className={WRAP}>
        <SectionIntro
          id="industries-heading"
          eyebrow="Industries We Serve"
          title="Digital Marketing for Your Industry"
        />
        <motion.ul
          variants={staggerList}
          initial={reduce ? false : "hidden"}
          whileInView="show"
          viewport={{ once: true, amount: 0.2 }}
          className="mt-8 grid gap-4 lg:mt-10 sm:grid-cols-2 lg:grid-cols-3"
        >
          {INDUSTRIES.map(({ name, desc, icon: Icon, href, image, imageAlt }) => (
            <motion.li key={name} variants={riseItem}>
              <a
                href={href}
                className="group block h-full overflow-hidden rounded-2xl border border-ink/10 bg-surface transition-colors hover:border-[#fdb905]"
              >
                <Image
                  src={image}
                  alt={imageAlt}
                  width={1448}
                  height={1086}
                  sizes="(min-width: 1024px) 420px, (min-width: 640px) 50vw, 100vw"
                  className="img-fade-b aspect-[4/3] w-full object-cover"
                />
                <span className="flex items-start gap-5 p-6">
                  <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#fdb905]/20 text-ink transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-110">
                    <Icon className="h-6 w-6" />
                  </span>
                  <span className="flex-1">
                    <span className="flex items-center justify-between gap-3">
                      <h3 className="text-[18px] font-semibold text-ink">{name}</h3>
                      <ArrowUpRight className="h-5 w-5 shrink-0 text-slate transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-ink" />
                    </span>
                    <p className="mt-1.5 text-[15px] leading-relaxed text-slate">{desc}</p>
                  </span>
                </span>
              </a>
            </motion.li>
          ))}
        </motion.ul>
        <div className="mt-8 text-center">
          <a href="/services" className="btn-light">
            Discover Industry-Specific Solutions
            <ArrowUpRight className="h-5 w-5" />
          </a>
        </div>
      </div>
    </section>
  );
}
