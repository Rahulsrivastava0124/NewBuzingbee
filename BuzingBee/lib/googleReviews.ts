import { unstable_cache } from "next/cache";
import { SITE_CONFIG } from "@/lib/constants";

/*
 * Google Business Profile reviews, read server-side from the Google Places API (New).
 *
 * Needs GOOGLE_PLACES_API_KEY (a Google Cloud key with "Places API (New)" enabled; keep it
 * server-only, never NEXT_PUBLIC_). The listing is SITE_CONFIG.googleBusiness.placeId (GOOGLE_PLACE_ID
 * overrides it; with neither it is found by name). With no key the reviews section is hidden.
 *
 * Google returns the overall rating, the total review count and up to 5 reviews ("most relevant").
 * The result is cached for 6 hours, so the API is called a few times a day, not on every visit.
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

async function load(): Promise<GoogleReviewsData> {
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
    // a rating with no words reads as an empty card
    .filter((r) => r.text && r.rating >= 4);

  return {
    rating: place.rating ?? 0,
    total: place.userRatingCount ?? 0,
    mapsUrl: place.googleMapsUri ?? SITE_CONFIG.googleBusiness.mapUrl,
    writeReviewUrl: `https://search.google.com/local/writereview?placeid=${encodeURIComponent(placeId)}`,
    reviews,
  };
}

// errors are thrown inside the cache, so a failed call is not kept for 6 hours
const cached = unstable_cache(load, ["google-reviews"], { revalidate: 21600 });

export async function fetchGoogleReviews(): Promise<GoogleReviewsData | null> {
  if (!process.env.GOOGLE_PLACES_API_KEY) return null;
  try {
    const data = await cached();
    return data.total > 0 ? data : null;
  } catch (err) {
    console.error("[GoogleReviews]", err);
    return null;
  }
}
