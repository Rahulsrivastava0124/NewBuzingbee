import { unstable_cache } from "next/cache";
import { SITE_CONFIG } from "@/lib/constants";

/*
 * Google Business Profile reviews for the home page, read server-side. Two sources:
 *
 * 1. Business Profile API (preferred): every review on the listing, with the overall rating and
 *    total count. Needs the owner's OAuth access (GBP_CLIENT_ID, GBP_CLIENT_SECRET, GBP_REFRESH_TOKEN,
 *    GBP_ACCOUNT_ID, GBP_LOCATION_ID; run `npm run gbp:auth` once to get them) and Google's approval
 *    for the Business Profile APIs on the Cloud project.
 * 2. Places API (fallback, used while the above is not set up): the rating, the count and at most
 *    5 reviews Google picks. Needs GOOGLE_PLACES_API_KEY.
 *
 * All values are server-only, never NEXT_PUBLIC_. With neither source set up the section is hidden.
 * The result is cached for an hour, so new reviews and the new count show up within the hour.
 */

export interface GoogleReview {
  id: string;
  author: string;
  authorUrl?: string;
  authorPhoto?: string;
  rating: number;
  text: string;
  when: string; // "2 weeks ago", as Google words it
  url?: string; // the review on Google Maps
}

export interface GoogleReviewsData {
  rating: number;
  total: number;
  mapsUrl: string;
  writeReviewUrl: string;
  reviews: GoogleReview[];
}

// Reviews kept off the home page (general marketing tips, not about BuzingBee), by how their text
// starts: the two Google APIs give the same review different ids. They still count in Google's total.
const HIDDEN_REVIEWS = [
  "Good user experience begins with understanding what visitors want",
  "Campaign plans should allow room for adjustments",
];

// a rating with no words reads as an empty card
const showReview = (r: GoogleReview) =>
  r.text !== "" && r.rating >= 4 && !HIDDEN_REVIEWS.some((start) => r.text.startsWith(start));

const API = "https://places.googleapis.com/v1";

interface PlaceReview {
  name?: string;
  rating?: number;
  relativePublishTimeDescription?: string;
  text?: { text?: string };
  originalText?: { text?: string };
  authorAttribution?: { displayName?: string; uri?: string; photoUri?: string };
  googleMapsUri?: string;
}

async function findPlaceId(key: string): Promise<string> {
  const res = await fetch(`${API}/places:searchText`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Goog-Api-Key": key, "X-Goog-FieldMask": "places.id" },
    body: JSON.stringify({ textQuery: SITE_CONFIG.googleBusiness.mapQuery }),
  });
  if (!res.ok) throw new Error(`Places text search failed: ${res.status} ${await res.text()}`);
  const id = (await res.json()).places?.[0]?.id;
  if (!id) throw new Error("Places text search found no listing");
  return id;
}

async function loadFromPlaces(): Promise<GoogleReviewsData> {
  // read here, not passed in: cache arguments become part of the stored cache key
  const key = process.env.GOOGLE_PLACES_API_KEY!;
  const placeId = process.env.GOOGLE_PLACE_ID || SITE_CONFIG.googleBusiness.placeId || (await findPlaceId(key));
  const res = await fetch(`${API}/places/${encodeURIComponent(placeId)}?languageCode=en`, {
    headers: {
      "X-Goog-Api-Key": key,
      "X-Goog-FieldMask": "rating,userRatingCount,googleMapsUri,reviews",
    },
  });
  if (!res.ok) throw new Error(`Place details failed: ${res.status} ${await res.text()}`);
  const place = await res.json();

  const reviews: GoogleReview[] = ((place.reviews ?? []) as PlaceReview[])
    .map((r, i) => ({
      id: r.name ?? String(i),
      author: r.authorAttribution?.displayName ?? "Google user",
      authorUrl: r.authorAttribution?.uri,
      authorPhoto: r.authorAttribution?.photoUri,
      rating: r.rating ?? 0,
      text: (r.originalText?.text ?? r.text?.text ?? "").trim(),
      when: r.relativePublishTimeDescription ?? "",
      url: r.googleMapsUri,
    }))
    .filter(showReview);

  return {
    rating: place.rating ?? 0,
    total: place.userRatingCount ?? 0,
    mapsUrl: place.googleMapsUri ?? SITE_CONFIG.googleBusiness.mapUrl,
    writeReviewUrl: `https://search.google.com/local/writereview?placeid=${encodeURIComponent(placeId)}`,
    reviews,
  };
}

/* ---------- Business Profile API: all reviews ---------- */

const GBP_ENV = ["GBP_CLIENT_ID", "GBP_CLIENT_SECRET", "GBP_REFRESH_TOKEN", "GBP_ACCOUNT_ID", "GBP_LOCATION_ID"] as const;
const hasBusinessProfile = () => GBP_ENV.every((k) => process.env[k]);

const STARS: Record<string, number> = { ONE: 1, TWO: 2, THREE: 3, FOUR: 4, FIVE: 5 };

interface GbpReview {
  reviewId?: string;
  reviewer?: { displayName?: string; profilePhotoUrl?: string; isAnonymous?: boolean };
  starRating?: string;
  comment?: string;
  createTime?: string;
}

// Google may add a translation, either "(Translated by Google) …\n\n(Original)\n…" or the
// original followed by "\n\n(Translated by Google) …"; keep the reviewer's own words
function ownWords(comment: string) {
  const original = comment.indexOf("(Original)");
  if (comment.startsWith("(Translated by Google)") && original >= 0) return comment.slice(original + 10).trim();
  return comment.split("\n\n(Translated by Google)")[0].trim();
}

/** "3 weeks ago", from the review date (worked out when the cache refreshes, so at most an hour off). */
function ago(iso?: string) {
  if (!iso) return "";
  const days = Math.max(0, Math.round((Date.now() - Date.parse(iso)) / 86_400_000));
  const rtf = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
  if (days < 7) return rtf.format(-days, "day");
  if (days < 30) return rtf.format(-Math.floor(days / 7), "week");
  if (days < 365) return rtf.format(-Math.floor(days / 30), "month");
  return rtf.format(-Math.floor(days / 365), "year");
}

async function accessToken(): Promise<string> {
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: process.env.GBP_CLIENT_ID!,
      client_secret: process.env.GBP_CLIENT_SECRET!,
      refresh_token: process.env.GBP_REFRESH_TOKEN!,
      grant_type: "refresh_token",
    }),
  });
  if (!res.ok) throw new Error(`Google token refresh failed: ${res.status} ${await res.text()}`);
  return (await res.json()).access_token;
}

async function loadFromBusinessProfile(): Promise<GoogleReviewsData> {
  const token = await accessToken();
  const base = `https://mybusiness.googleapis.com/v4/accounts/${process.env.GBP_ACCOUNT_ID}/locations/${process.env.GBP_LOCATION_ID}/reviews`;
  const all: GbpReview[] = [];
  let rating = 0;
  let total = 0;
  let pageToken = "";
  // newest first, 50 a page (the API's maximum); capped so a runaway loop can't hammer the API
  for (let page = 0; page < 40; page++) {
    const url = `${base}?pageSize=50&orderBy=updateTime%20desc${pageToken ? `&pageToken=${encodeURIComponent(pageToken)}` : ""}`;
    const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
    if (!res.ok) throw new Error(`Business Profile reviews failed: ${res.status} ${await res.text()}`);
    const body = await res.json();
    rating = body.averageRating ?? rating;
    total = body.totalReviewCount ?? total;
    all.push(...((body.reviews ?? []) as GbpReview[]));
    pageToken = body.nextPageToken ?? "";
    if (!pageToken) break;
  }

  const placeId = process.env.GOOGLE_PLACE_ID || SITE_CONFIG.googleBusiness.placeId;
  return {
    rating,
    total,
    mapsUrl: SITE_CONFIG.googleBusiness.mapUrl,
    writeReviewUrl: `https://search.google.com/local/writereview?placeid=${encodeURIComponent(placeId)}`,
    reviews: all
      .map((r, i) => ({
        id: r.reviewId ?? String(i),
        author: r.reviewer?.isAnonymous ? "Google user" : (r.reviewer?.displayName ?? "Google user"),
        authorPhoto: r.reviewer?.profilePhotoUrl,
        rating: STARS[r.starRating ?? ""] ?? 0,
        text: ownWords(r.comment ?? ""),
        when: ago(r.createTime),
      }))
      .filter(showReview),
  };
}

/* ---------- cache + source choice ---------- */

// one cache per source, refreshed hourly; errors are thrown inside the cache, so a failed call
// is not kept, and a Business Profile failure falls back to Places
const cachedBusinessProfile = unstable_cache(loadFromBusinessProfile, ["google-reviews", "business-profile"], { revalidate: 3600 });
const cachedPlaces = unstable_cache(loadFromPlaces, ["google-reviews", "places"], { revalidate: 3600 });

export async function fetchGoogleReviews(): Promise<GoogleReviewsData | null> {
  const places = !!process.env.GOOGLE_PLACES_API_KEY;
  if (hasBusinessProfile()) {
    try {
      const data = await cachedBusinessProfile();
      if (data.total > 0) return data;
    } catch (err) {
      // e.g. API access not approved yet or the refresh token revoked: fall back to Places below
      console.error("[GoogleReviews] Business Profile:", err);
    }
  }
  if (!places) return null;
  try {
    const data = await cachedPlaces();
    return data.total > 0 ? data : null;
  } catch (err) {
    console.error("[GoogleReviews] Places:", err);
    return null;
  }
}
