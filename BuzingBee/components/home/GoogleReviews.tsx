"use client";

import { useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Star, ExternalLink } from "lucide-react";
import type { GoogleReviewsData } from "@/lib/googleReviews";
import { WRAP, SectionIntro, Reveal } from "./shared";

const initials = (name: string) =>
  name
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

/** Stars filled to the rating, including a part-filled last star (4.7 → 70% of the fifth). */
function Stars({ value, size = "h-5 w-5" }: { value: number; size?: string }) {
  return (
    <span className="flex gap-0.5" role="img" aria-label={`${value.toFixed(1)} out of 5 stars`}>
      {[0, 1, 2, 3, 4].map((i) => {
        const fill = Math.max(0, Math.min(1, value - i));
        return (
          <span key={i} className={`relative ${size}`} aria-hidden="true">
            <Star className={`absolute inset-0 ${size} fill-ink/10 text-ink/10`} />
            <span className="absolute inset-0 overflow-hidden" style={{ width: `${fill * 100}%` }}>
              <Star className={`${size} fill-[#fdb905] text-[#fdb905]`} />
            </span>
          </span>
        );
      })}
    </span>
  );
}

/** Google-hosted profile photo; initials if there is none or it fails to load. */
function Avatar({ name, photo }: { name: string; photo?: string }) {
  const [failed, setFailed] = useState(false);
  if (photo && !failed)
    return (
      // a plain <img> keeps Google's photo off the image optimiser
      <img
        src={photo}
        alt=""
        width={44}
        height={44}
        loading="lazy"
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="h-11 w-11 shrink-0 rounded-full object-cover"
      />
    );
  return (
    <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#fdb905] font-bold text-[#12141c]">
      {initials(name)}
    </span>
  );
}

const GoogleG = () => (
  <svg viewBox="0 0 48 48" aria-hidden="true" className="h-5 w-5 shrink-0">
    <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
    <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
    <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2c-2 1.5-4.5 2.4-7.2 2.4-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
    <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
  </svg>
);

/*
 * 12. Google reviews: the Business Profile's overall rating and total review count, then the reviews
 * Google returns, in a row that scrolls sideways (snap scrolling; arrows on larger screens).
 * Data comes from the server page (lib/googleReviews.ts); the section is not rendered without it.
 */
export default function GoogleReviews({ data }: { data: GoogleReviewsData }) {
  const row = useRef<HTMLUListElement>(null);
  const scroll = (dir: number) => {
    const el = row.current;
    if (el) el.scrollBy({ left: dir * el.clientWidth * 0.9, behavior: "smooth" });
  };
  const count = data.total.toLocaleString("en-IN");

  return (
    <section aria-labelledby="reviews-heading" className="bg-comb/50 py-20 lg:py-28">
      <div className={WRAP}>
        <SectionIntro
          id="reviews-heading"
          eyebrow="Google Reviews"
          title="What Our Clients Say"
          lead="Reviews from business owners we have worked with, straight from our Google Business Profile."
        />

        {/* summary: rating, stars and total count */}
        <Reveal className="mx-auto mt-12 flex max-w-[860px] flex-col items-center gap-6 rounded-[28px] border border-ink/10 bg-surface p-6 sm:flex-row sm:justify-between sm:p-8">
          <div className="flex items-center gap-5">
            <span className="text-[48px] font-semibold leading-none tracking-[-0.02em] text-ink">
              {data.rating.toFixed(1)}
            </span>
            <span>
              <Stars value={data.rating} size="h-6 w-6" />
              <span className="mt-2 flex items-center gap-2 text-[15px] text-slate">
                <GoogleG />
                Based on {count} Google review{data.total === 1 ? "" : "s"}
              </span>
            </span>
          </div>
          <div className="flex flex-wrap justify-center gap-3">
            <a
              href={data.mapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full border border-ink/15 px-5 py-2.5 text-[15px] font-medium text-ink transition-colors hover:bg-ink/5"
            >
              See all {count} reviews
              <ExternalLink aria-hidden="true" className="h-4 w-4" />
            </a>
            <a
              href={data.writeReviewUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center rounded-full bg-[#fdb905] px-5 py-2.5 text-[15px] font-semibold text-[#12141c] transition-opacity hover:opacity-90"
            >
              Write a review
            </a>
          </div>
        </Reveal>

        {data.reviews.length > 0 && (
          <Reveal className="relative mt-10">
            <ul
              ref={row}
              aria-label="Google reviews"
              className="flex snap-x snap-mandatory gap-5 overflow-x-auto pb-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            >
              {data.reviews.map((r) => (
                <li
                  key={r.id}
                  className="flex w-[85%] shrink-0 snap-start flex-col rounded-[24px] border border-ink/10 bg-surface p-6 sm:w-[360px]"
                >
                  <div className="flex items-center gap-3">
                    <Avatar name={r.author} photo={r.authorPhoto} />
                    <span className="min-w-0 flex-1">
                      {r.authorUrl ? (
                        <a
                          href={r.authorUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="block truncate font-semibold text-ink hover:underline"
                        >
                          {r.author}
                        </a>
                      ) : (
                        <span className="block truncate font-semibold text-ink">{r.author}</span>
                      )}
                      <span className="block text-[14px] text-slate">{r.when}</span>
                    </span>
                    <GoogleG />
                  </div>
                  <div className="mt-4">
                    <Stars value={r.rating} size="h-4 w-4" />
                  </div>
                  <p className="mt-3 line-clamp-6 text-[16px] leading-relaxed text-ink">{r.text}</p>
                  {r.url && (
                    <a
                      href={r.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-auto pt-4 text-[14px] font-medium text-slate hover:text-ink hover:underline"
                    >
                      Read on Google
                    </a>
                  )}
                </li>
              ))}
            </ul>
            {data.reviews.length > 1 && (
              <div className="mt-4 hidden justify-end gap-2 sm:flex">
                <button
                  type="button"
                  aria-label="Previous reviews"
                  onClick={() => scroll(-1)}
                  className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-ink/15 text-ink transition-colors hover:bg-ink/5"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  aria-label="Next reviews"
                  onClick={() => scroll(1)}
                  className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-ink/15 text-ink transition-colors hover:bg-ink/5"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              </div>
            )}
          </Reveal>
        )}
      </div>
    </section>
  );
}
