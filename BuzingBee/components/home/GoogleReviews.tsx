"use client";

import { useState } from "react";
import { Star } from "lucide-react";
import { SiTrustpilot } from "react-icons/si";
import type { GoogleReview, GoogleReviewsData } from "@/lib/googleReviews";
import { WRAP, SectionIntro, Reveal } from "./shared";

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

const BACKDROPS = ["#fdd66b", "#cdbcfb", "#bfe5cf", "#ffcdb8", "#bcdcf7"];
const SHIRTS = ["#6d3df2", "#fdb905", "#12141c", "#1f9d78"];
const SKINS = ["#e8b48c", "#d39a6e", "#b97b50"];
const HAIRS = [
  "M17 27C15 13 24 8 33 9c10 0 16 7 14 18-2-5-6-8-11-8-7 1-14 1-19 8z",
  "M17 28c-3-12 4-20 15-20s18 8 15 20c-1-4-3-7-6-9-6 2-13 1-17-2-3 2-6 6-7 11z",
  "M17 28c-5-4-3-11 2-13 1-6 9-9 14-6 6-2 13 2 13 8 4 3 4 8 1 11-1-4-3-7-6-8-6 1-12 1-18 0-3 1-5 4-6 8z",
];

/** A drawn face, plainly an illustration: the look is picked from the name, so it stays the same on every visit. */
function DrawnAvatar({ name }: { name: string }) {
  let n = 7;
  for (const c of name) n = (n * 31 + c.codePointAt(0)!) >>> 0;
  const pick = <T,>(list: T[]) => {
    const item = list[n % list.length];
    n = Math.floor(n / list.length);
    return item;
  };
  const backdrop = pick(BACKDROPS);
  const shirt = pick(SHIRTS);
  const skin = pick(SKINS);
  const hair = pick(HAIRS);
  const glasses = pick([true, false]);
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" className="h-11 w-11 shrink-0 rounded-full" style={{ background: backdrop }}>
      <path d="M8 66c0-14 10-20 24-20s24 6 24 20z" fill={shirt} />
      <path d="M26 38h12v9a6 6 0 0 1-12 0z" fill={skin} />
      <ellipse cx="32" cy="29" rx="13" ry="15" fill={skin} />
      <path d={hair} fill="#2b1a33" />
      <circle cx="27" cy="30" r="1.6" fill="#2b1a33" />
      <circle cx="37" cy="30" r="1.6" fill="#2b1a33" />
      <path d="M27.5 36.5q4.5 4 9 0" fill="none" stroke="#2b1a33" strokeWidth="1.8" strokeLinecap="round" />
      {glasses && (
        <g fill="none" stroke="#2b1a33" strokeWidth="1.4">
          <circle cx="26.5" cy="30" r="4.5" />
          <circle cx="37.5" cy="30" r="4.5" />
          <path d="M31 30h2" />
        </g>
      )}
    </svg>
  );
}

/** The reviewer's own Google photo; a drawn face if they have none (Google sends a letter) or it fails to load. */
function Avatar({ name, photo }: { name: string; photo?: string }) {
  const [failed, setFailed] = useState(false);
  // ponytail: goes by the URL ("/a-/" = own photo, "/a/" = usually Google's letter), so a few own photos
  // under "/a/" get a drawn face too; compare the image itself if that matters
  if (photo?.includes("/a-/") && !failed)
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
  return <DrawnAvatar name={name} />;
}

const GoogleG = () => (
  <svg viewBox="0 0 48 48" aria-hidden="true" className="h-5 w-5 shrink-0">
    <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
    <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
    <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2c-2 1.5-4.5 2.4-7.2 2.4-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
    <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
  </svg>
);

/* Our profiles on other review sites, shown as pills on the rating card. Add `rating` and `count` only
   as the site itself shows them; until a profile has reviews its badge asks for one instead. */
const REVIEW_SITES: { name: string; url: string; icon: typeof SiTrustpilot; color: string; rating?: number; count?: number }[] = [
  { name: "Trustpilot", url: "https://www.trustpilot.com/review/buzingbee.com", icon: SiTrustpilot, color: "#00b67a" },
];

// `repeat`: a copy for the loop, kept away from screen readers and the keyboard; its links still take
// clicks (no `inert`), since visitors cannot tell a copy from the original
function ReviewCard({ r, repeat = false }: { r: GoogleReview; repeat?: boolean }) {
  return (
    <li aria-hidden={repeat || undefined} className="flex w-[300px] shrink-0 flex-col rounded-[24px] border border-ink/10 bg-surface p-6 sm:w-[360px]">
      <div className="flex items-center gap-3">
        <Avatar name={r.author} photo={r.authorPhoto} />
        <span className="min-w-0 flex-1">
          {r.authorUrl ? (
            <a href={r.authorUrl} tabIndex={repeat ? -1 : undefined} target="_blank" rel="noopener noreferrer" className="block truncate font-semibold text-ink hover:underline">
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
        <a href={r.url} tabIndex={repeat ? -1 : undefined} target="_blank" rel="noopener noreferrer" className="mt-auto pt-4 text-[14px] font-medium text-slate hover:text-ink hover:underline">
          Read on Google
        </a>
      )}
    </li>
  );
}

// enough cards in one pass of the loop to fill a wide screen, so the seam never shows
const MIN_LOOP = 8;
// seconds each card takes to slide by
const SECONDS_PER_CARD = 7;

/*
 * 12. Google reviews: every review we get
 * from Google (lib/googleReviews.ts) sliding by in an endless loop: the list is drawn twice and slid -50%
 * (the shared .marquee animation). It pauses on hover or keyboard focus; with reduced motion it stops
 * and the row scrolls sideways by hand instead.
 * Beside the heading: the overall rating and total review count, with a link to write one.
 * Data comes from the server page (lib/googleReviews.ts); the section is not rendered without it.
 */
export default function GoogleReviews({ data }: { data: GoogleReviewsData }) {
  // repeat short lists so one pass of the loop is at least MIN_LOOP cards long
  const pass = Array.from({ length: Math.ceil(MIN_LOOP / Math.max(1, data.reviews.length)) }, () => data.reviews).flat();
  const count = data.total.toLocaleString("en-IN");

  return (
    <section aria-labelledby="reviews-heading" className="bg-comb/50 py-10 lg:py-12">
      <div className={WRAP}>
        <div className="flex flex-col gap-10 xl:flex-row xl:items-end xl:justify-between">
          <SectionIntro
            id="reviews-heading"
            eyebrow="Google Reviews"
            align="left"
            title="What Our Clients Say"
            lead="Reviews from business owners we have worked with, straight from our Google Business Profile."
          />
          {/* Google rating beside the heading, level with its lead line */}
          <Reveal className="relative w-full max-w-[860px] xl:w-auto xl:min-w-[560px] xl:shrink-0 rounded-[28px] border border-ink/10 bg-surface p-6 pt-9 sm:p-8">
            {/* pills on the top edge of the card, so they take no extra height */}
            <ul className="absolute right-6 top-0 flex -translate-y-1/2 gap-2 sm:right-8">
              {REVIEW_SITES.map(({ name, url, icon: Icon, color, rating, count: reviews }) => (
                <li key={name}>
                  <a href={url} target="_blank" rel="noopener noreferrer" className="group flex items-center gap-1.5 rounded-full border border-ink/15 bg-surface px-3.5 py-1.5 text-[14px] text-slate transition-colors hover:border-ink/40">
                    <Icon className="h-4 w-4 shrink-0" style={{ color }} aria-hidden="true" />
                    <span className="font-semibold text-ink">{name}</span>
                    {rating && reviews ? (
                      <>
                        <Stars value={rating} size="h-4 w-4" />
                        {rating.toFixed(1)} ({reviews})
                      </>
                    ) : (
                      <span className="underline-offset-4 group-hover:underline">Review us</span>
                    )}
                  </a>
                </li>
              ))}
            </ul>
            <div className="flex flex-col items-center gap-6 sm:flex-row sm:justify-between">
            <div className="flex items-center gap-5">
              <span className="text-[48px] font-semibold leading-none tracking-[-0.02em] text-ink">
                {data.rating.toFixed(1)}
              </span>
              <span>
                <Stars value={data.rating} size="h-6 w-6" />
                <span className="mt-2 flex items-center gap-2 text-[15px] text-slate sm:whitespace-nowrap">
                  <GoogleG />
                  Based on {count} Google review{data.total === 1 ? "" : "s"}
                </span>
              </span>
            </div>
            <div className="flex flex-wrap justify-center gap-3 whitespace-nowrap sm:flex-nowrap">
              <a
                href={data.writeReviewUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center rounded-full bg-[#fdb905] px-5 py-2.5 text-[15px] font-semibold text-[#12141c] transition-opacity hover:opacity-90"
              >
                Write a review
              </a>
            </div>
            </div>
          </Reveal>
        </div>

        {data.reviews.length > 0 && (
          <Reveal className="mt-8 lg:mt-10">
            <div
              aria-label={`Google reviews (${data.reviews.length})`}
              role="region"
              className="-mx-4 overflow-hidden py-2 [mask-image:linear-gradient(to_right,transparent,black_5%,black_95%,transparent)] sm:-mx-6 lg:-mx-12 motion-reduce:overflow-x-auto"
            >
              <div
                className="marquee flex w-max [&:focus-within]:[animation-play-state:paused]"
                style={{ animationDuration: `${pass.length * SECONDS_PER_CARD}s` }}
              >
                <ul className="flex gap-5 pr-5">
                  {pass.map((r, i) => (
                    <ReviewCard key={`${r.id}-${i}`} r={r} repeat={i >= data.reviews.length} />
                  ))}
                </ul>
                {/* second copy for the seamless loop: hidden from screen readers and keyboard */}
                <ul aria-hidden="true" className="flex gap-5 pr-5 motion-reduce:hidden">
                  {pass.map((r, i) => (
                    <ReviewCard key={`${r.id}-copy-${i}`} r={r} repeat />
                  ))}
                </ul>
              </div>
            </div>
          </Reveal>
        )}
      </div>
    </section>
  );
}
