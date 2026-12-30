import { setPendingPolygonFocusUuid } from "@/context/polygonTableInteraction.store";
import type { SitePolygonMapEntryDto } from "@/generated/v3/researchService/researchServiceSchemas";
import { SITE_POLYGON_TAB_HEADER_ID } from "@/pages/site/[uuid]/constants/sitePolygonMapSizing";
import { router } from "@/router/useRouter";

const SITE_DETAIL_PATH = "/site/[uuid]";

export { SITE_DETAIL_PATH };

let viewDetailsSiteUuid: string | null = null;

export const setViewDetailsSiteUuid = (siteUuid?: string | null): void => {
  viewDetailsSiteUuid = siteUuid != null && siteUuid !== "" ? siteUuid : null;
};

export const resolveViewDetailsSiteUuid = (sitePolygon?: SitePolygonMapEntryDto): string | null => {
  const siteId = sitePolygon?.siteId;
  if (siteId != null && siteId !== "") {
    return siteId;
  }

  return viewDetailsSiteUuid;
};

export const canNavigateToSitePolygonViewDetails = (
  geometryUuid: string | null,
  siteUuid: string | null,
  pathname: string = router.pathname
): boolean => {
  if (geometryUuid == null || geometryUuid === "") {
    return false;
  }

  return pathname === SITE_DETAIL_PATH || (siteUuid != null && siteUuid !== "");
};

export const scrollToSitePolygonTabHeader = (): void => {
  document.getElementById(SITE_POLYGON_TAB_HEADER_ID)?.scrollIntoView({ block: "start" });
};

export const EDIT_POLYGON_QUERY_PARAM = "editPolygon";

export const buildSitePolygonEditUrl = (
  siteUuid: string,
  sitePolygonUuid: string,
  options?: { adminReview?: boolean }
): string => {
  const editQuery = `${EDIT_POLYGON_QUERY_PARAM}=${encodeURIComponent(sitePolygonUuid)}`;
  if (options?.adminReview === true) {
    return `/site/${siteUuid}/polygon-review?${editQuery}`;
  }

  return `/site/${siteUuid}?tab=polygons&${editQuery}`;
};

export const navigateToSitePolygonViewDetails = (geometryUuid: string, siteUuid: string | null | undefined): void => {
  if (geometryUuid === "") {
    return;
  }

  setPendingPolygonFocusUuid(geometryUuid);

  if (router.pathname === SITE_DETAIL_PATH) {
    void router.push({ pathname: router.pathname, query: { ...router.query, tab: "polygons" } }, undefined, {
      shallow: true
    });
    requestAnimationFrame(() => {
      scrollToSitePolygonTabHeader();
    });
    return;
  }

  if (siteUuid != null && siteUuid !== "") {
    void router.push(`/site/${siteUuid}?tab=polygons`, undefined, { scroll: false });
  }
};
