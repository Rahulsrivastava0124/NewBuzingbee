"use client";

import GradientTitle from "@/components/GradientTitle";
import { motion } from "framer-motion";

interface SectionHeadingProps {
  title: string;
  subtitle?: string;
  /** "split": subtitle on the right from lg up; "left": subtitle under the title */
  align?: "split" | "left";
}

export default function SectionHeading({ title, subtitle, align = "split" }: SectionHeadingProps) {
  const split = align === "split";
  return (
    <motion.div
      initial={{ y: 30 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-50px" }}
      transition={{ duration: 0.6 }}
      className={`mb-12 md:mb-16 ${split ? "lg:flex lg:items-end lg:justify-between lg:gap-16" : ""}`}
    >
      <div>
        <h2 className="heading-section"><GradientTitle>{title}</GradientTitle></h2>
        <div className="mt-4 h-1 w-16 rounded-full bg-accent" />
      </div>
      {subtitle && (
        <p className={`mt-4 max-w-2xl text-base leading-relaxed text-textBody md:text-lg ${split ? "lg:mt-0 lg:w-[46%] lg:shrink-0" : ""}`}>
          {subtitle}
        </p>
      )}
    </motion.div>
  );
}
