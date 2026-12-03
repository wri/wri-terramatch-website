import { PageContext } from "@/utils/analytics/pageContext";
import { trackBreadcrumbEvent } from "@/utils/ga4";

/** The page types a breadcrumb leads to, from the vocabulary agreed with the analytics team. */
export type BreadcrumbDestination =
  | "admin"
  | "nurseries_index"
  | "nursery"
  | "organisation"
  | "polygons_index"
  | "project"
  | "projects_index"
  | "report"
  | "reports_index"
  | "site"
  | "sites_index";

// Keyed by the first path segment. Admin links keep their route in the hash, so they never have a second segment.
const INDEX_DESTINATIONS: Partial<Record<string, BreadcrumbDestination>> = {
  admin: "admin",
  "my-projects": "projects_index",
  nursery: "nurseries_index",
  "polygon-review": "polygons_index",
  reports: "reports_index",
  site: "sites_index"
};

const DETAIL_DESTINATIONS: Partial<Record<string, BreadcrumbDestination>> = {
  nursery: "nursery",
  organization: "organisation",
  project: "project",
  reports: "report",
  site: "site"
};

export const toBreadcrumbDestination = (link: string): BreadcrumbDestination | undefined => {
  const [root, detail] = link
    .split(/[?#]/)[0]
    .split("/")
    .filter(segment => segment !== "");
  return (detail == null ? INDEX_DESTINATIONS : DETAIL_DESTINATIONS)[root];
};

export const trackBreadcrumbClicked = ({
  pageContext,
  breadcrumbLevel,
  link
}: {
  pageContext: PageContext;
  breadcrumbLevel: number;
  link: string;
}): void => {
  trackBreadcrumbEvent("breadcrumb_clicked", {
    page_context: pageContext,
    breadcrumb_level: breadcrumbLevel,
    destination: toBreadcrumbDestination(link)
  });
};
