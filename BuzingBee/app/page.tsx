import HomeContent from "@/components/home/HomeContent";
import HomeCaseStudies from "@/components/home/HomeCaseStudies";
import { fetchCaseStudies } from "@/lib/caseStudy";

// The page is built ahead and refreshed every 10 minutes, so new case studies
// show up without making every visit wait on the API.
export const revalidate = 600;

export default async function HomePage() {
  const caseStudies = await fetchCaseStudies({ next: { revalidate: 600 } }).catch((err) => {
    console.error("[HomePage] Failed to fetch case studies:", err);
    return [];
  });
  return (
    <HomeContent
      caseStudies={
        caseStudies.length > 0 && (
          <HomeCaseStudies
            items={caseStudies.slice(0, 3).map(({ id, title, slug, client, industry, summary, image, category, metrics }) => ({
              id,
              title,
              slug,
              client,
              industry,
              summary,
              image,
              category,
              metrics,
            }))}
          />
        )
      }
    />
  );
}
