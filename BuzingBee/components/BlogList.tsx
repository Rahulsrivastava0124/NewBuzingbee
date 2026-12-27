"use client";

import { useState } from "react";
import BlogCard from "@/components/BlogCard";
import type { BlogCardItem } from "@/lib/blog";

const STEP = 9;

/* The first 9 posts, 9 more per click. Every card is in the HTML from the start (only hidden),
   so search engines still find a link to each post. */
export default function BlogList({ posts }: { posts: BlogCardItem[] }) {
  const [shown, setShown] = useState(STEP);
  return (
    <div className="container-max">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8">
        {posts.map((post, i) => (
          <div key={post.id} className={i < shown ? undefined : "hidden"}>
            <BlogCard {...post} index={i} />
          </div>
        ))}
      </div>
      {shown < posts.length && (
        <div className="mt-10 text-center">
          <button type="button" onClick={() => setShown((n) => n + STEP)} className="btn-light">
            Load more
          </button>
        </div>
      )}
    </div>
  );
}
