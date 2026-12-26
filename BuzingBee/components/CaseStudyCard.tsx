"use client";

import { motion } from "framer-motion";
import { ArrowRight, Building2, Tag } from "lucide-react";
import Link from "next/link";
import CmsImage from "@/components/CmsImage";

interface CaseStudyCardProps {
  title: string;
  slug: string;
  client: string;
  industry: string;
  summary: string;
  image: string;
  category: string;
  metrics: Array<{ label: string; value: string }>;
  index: number;
}

export default function CaseStudyCard({
  title,
  slug,
  client,
  industry,
  summary,
  image,
  category,
  metrics,
  index,
}: CaseStudyCardProps) {
  const topMetrics = metrics?.slice(0, 3) ?? [];

  return (
    <motion.div
      initial={{ y: 30 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-30px" }}
      transition={{ duration: 0.5, delay: (index % 3) * 0.1 }}
      className="relative bg-card border border-border rounded-[14px] overflow-hidden
                 transition-all duration-300 hover:border-borderHover group"
    >
      {/* Image: 16:9 like the banners, so the whole image shows */}
      <div className="aspect-video bg-bgSection relative overflow-hidden">
        {image ? (
          <CmsImage
            src={image}
            alt={title}
            sizes="(min-width: 1024px) 440px, (min-width: 768px) 50vw, 100vw"
            className="object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-accent/20 via-accent/5 to-transparent flex items-center justify-center">
            <span className="text-accent/40 text-sm font-semibold">
              Case Study
            </span>
          </div>
        )}
        {/* Metrics on the image: white boxes, dark text in both themes so they read on any banner */}
        {topMetrics.length > 0 && (
          <div className="absolute bottom-3 right-3 flex max-w-[calc(100%-1.5rem)] flex-wrap justify-end gap-2">
            {topMetrics.map((m, i) => (
              <div key={i} className="rounded-lg bg-white px-3 py-1.5 text-center shadow-md">
                <div className="text-sm font-bold text-[#12141c]">{m.value}</div>
                <div className="text-xs text-[#12141c]/70">{m.label}</div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Content */}
      <div className="p-6">
        {/* Client & Industry */}
        <div className="flex flex-wrap items-center gap-3 text-xs text-textMuted mb-3">
          {/* Several categories can be set ("SEO, Ads, …"): the badge shows the first */}
          {category && (
            <span className="max-w-full truncate rounded-full bg-accent px-2.5 py-0.5 font-bold text-bgPrimary">
              {category.split(",")[0].trim().replace(/\.$/, "")}
            </span>
          )}
          {client && (
            <div className="flex items-center gap-1">
              <Building2 className="w-3 h-3" />
              {client}
            </div>
          )}
          {industry && (
            <div className="flex items-center gap-1">
              <Tag className="w-3 h-3" />
              {industry}
            </div>
          )}
        </div>

        <h3
          className="text-lg font-bold text-textHeading font-heading mb-2 line-clamp-2
                     group-hover:text-accent transition-colors duration-300"
        >
          {title}
        </h3>

        <p className="text-textMuted text-sm leading-relaxed mb-4 line-clamp-3">
          {summary}
        </p>

        <Link
          href={`/case-studies/${slug}`}
          className="inline-flex items-center gap-2 text-accent text-sm font-semibold
                     group-hover:gap-3 transition-all duration-300 after:absolute after:inset-0"
        >
          {/* the link's ::after covers the card, so a click anywhere on it opens the page */}
          Read Case Study <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    </motion.div>
  );
}
