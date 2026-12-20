"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import BlogCard from "@/components/BlogCard";
import type { BlogCardItem } from "@/lib/blog";
import { WRAP, SectionIntro } from "./shared";

/* 16. Blog & insights: the latest three posts. */
export default function HomeBlog({ posts }: { posts: BlogCardItem[] }) {
  return (
    <section aria-labelledby="blog-heading" className="bg-comb/50 py-16 lg:py-20">
      <div className={WRAP}>
        <SectionIntro
          id="blog-heading"
          eyebrow="Blog & Insights"
          title="Digital Marketing Tips and Guides"
          lead="Practical articles on SEO, Google and Meta ads, social media, websites and AI tools, written for business owners in India."
        />
        <div className="mt-10 grid grid-cols-1 lg:mt-12 gap-6 md:grid-cols-2 md:gap-8 lg:grid-cols-3">
          {posts.map((post, i) => (
            <BlogCard key={post.id} {...post} index={i} />
          ))}
        </div>
        <div className="mt-10 text-center">
          <Link href="/blog" className="btn-honey">
            Read All Articles <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </section>
  );
}
