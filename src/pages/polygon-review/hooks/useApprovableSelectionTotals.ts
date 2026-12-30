import { sumBy } from "lodash";
import { useMemo } from "react";

import { useSitePolygonSummary } from "@/connections/SitePolygons";
import type { SitePolygonLightDto } from "@/generated/v3/researchService/researchServiceSchemas";
import { isSitePolygonApprovable } from "@/utils/sitePolygonReview";

import { type PolygonSelectionFilter, toApprovableFilter } from "../utils/polygonSelection";

export type ApprovableTotals = {
  count: number;
  area: number;
};

const NO_APPROVABLE_POLYGONS: ApprovableTotals = { count: 0, area: 0 };

type UseApprovableSelectionTotalsParams = {
  projectUuid: string | null;
  siteUuids: string[];
  filter: PolygonSelectionFilter;
  isAllSelected: boolean;
  excludedPolygons: SitePolygonLightDto[];
};

export const useApprovableSelectionTotals = ({
  projectUuid,
  siteUuids,
  filter,
  isAllSelected,
  excludedPolygons
}: UseApprovableSelectionTotalsParams): ApprovableTotals | undefined => {
  const approvableFilter = useMemo(() => toApprovableFilter(filter), [filter]);
  const isSummaryNeeded = isAllSelected && projectUuid != null && approvableFilter != null;
  const [isSummaryLoaded, { data: summary }] = useSitePolygonSummary({
    entityName: "projects",
    entityUuid: projectUuid ?? undefined,
    siteUuids,
    filter: approvableFilter ?? {},
    enabled: isSummaryNeeded
  });

  return useMemo(() => {
    if (!isAllSelected || projectUuid == null) return undefined;
    if (approvableFilter == null) return NO_APPROVABLE_POLYGONS;
    if (!isSummaryLoaded || summary == null) return undefined;

    const excludedApprovable = excludedPolygons.filter(isSitePolygonApprovable);
    return {
      count: Math.max(summary.totalPolygons - excludedApprovable.length, 0),
      area: Math.max(summary.sumCalcArea - sumBy(excludedApprovable, polygon => polygon.calcArea ?? 0), 0)
    };
  }, [approvableFilter, excludedPolygons, isAllSelected, isSummaryLoaded, projectUuid, summary]);
};
