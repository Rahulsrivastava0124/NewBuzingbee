"use client";

import { motion } from "framer-motion";
import { Calendar, ArrowRight, Eye } from "lucide-react";
import Link from "next/link";

interface BlogCardProps {
  title: string;
  excerpt: string;
  category: string;
  date: string;
  image: string;
  slug: string;
  views: number | null;
  index: number;
}

export default function BlogCard({
  title,
  excerpt,
  category,
  date,
  image,
  slug,
  views,
  index,
}: BlogCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 30 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-30px" }}
      transition={{ duration: 0.5, delay: index * 0.1 }}
      className="bg-card border border-border rounded-[14px] overflow-hidden
                 transition-all duration-300 hover:border-borderHover group"
    >
      {/* 16:9 like the blog banners, so the whole image shows instead of a cropped strip */}
      <div className="aspect-video bg-bgSection relative overflow-hidden">
        {image ? (
          <img
            src={image}
            alt={title}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
            loading="lazy"
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-accent/20 to-transparent text-accent/50">
            <span className="text-sm font-semibold">BuzingBee Blog</span>
          </div>
        )}
      </div>
      <div className="p-6">
        <div className="flex items-center justify-between gap-2 text-textMuted text-xs mb-3">
          <div className="flex min-w-0 items-center gap-2">
            {category && (
              <span className="truncate rounded-full bg-accent px-2.5 py-0.5 font-bold text-bgPrimary">{category}</span>
            )}
            <Calendar className="w-3 h-3 shrink-0" />
            <span className="shrink-0">{date}</span>
          </div>
          {views != null && (
            <div className="flex shrink-0 items-center gap-1" title="Unique visitors">
              <Eye className="w-3 h-3" aria-hidden="true" />
              <span>{views.toLocaleString("en-IN")} {views === 1 ? "visitor" : "visitors"}</span>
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
          {excerpt}
        </p>
        <Link
          href={`/blog/${slug}`}
          className="inline-flex items-center gap-2 text-accent text-sm font-semibold
                     group-hover:gap-3 transition-all duration-300"
        >
          Read More <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    </motion.div>
  );
}
