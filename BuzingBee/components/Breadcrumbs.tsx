import Link from "next/link";
import type { Crumb } from "@/lib/seo";

// Visible trail matching the page's BreadcrumbList; the last crumb is the current page
export default function Breadcrumbs({ crumbs }: { crumbs: Crumb[] }) {
  return (
    <nav aria-label="Breadcrumb" className="mb-4 text-sm text-textMuted">
      <ol className="flex flex-wrap items-center gap-x-2 gap-y-1">
        {crumbs.map((c, i) => {
          const last = i === crumbs.length - 1;
          return (
            <li key={c.path} className="flex min-w-0 items-center gap-2">
              {last ? (
                <span aria-current="page" className="line-clamp-1 text-textBody">
                  {c.name}
                </span>
              ) : (
                <>
                  <Link href={c.path} className="hover:text-accent">
                    {c.name}
                  </Link>
                  <span aria-hidden="true">/</span>
                </>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
