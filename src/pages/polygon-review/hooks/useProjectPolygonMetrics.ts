import { isEmpty } from "lodash";
import { useMemo } from "react";

import { SitePolygonMapIndexFilter, useSitePolygonSummary } from "@/connections/SitePolygons";
import type { SitePolygonSummaryDto } from "@/generated/v3/researchService/researchServiceSchemas";
import { useRetainedWhileReloading } from "@/hooks/useRetainedWhileReloading";
import { toCalcAreaBounds } from "@/pages/site/[uuid]/components/polygonFilter.constants";

type UseProjectPolygonMetricsParams = {
  projectUuid: string | null;
  siteUuids: string[];
  polygonFilter: SitePolygonMapIndexFilter;
};

export type PolygonMetricTotals = {
  polygonCount: number;
  treesPlanted: number;
  restorationAreaHa: number;
};

export const toTotals = (summary: SitePolygonSummaryDto | null | undefined): PolygonMetricTotals | null =>
  summary == null
    ? null
    : {
        polygonCount: summary.totalPolygons,
        treesPlanted: summary.sumNumTrees,
        restorationAreaHa: Math.round(summary.sumCalcArea * 100) / 100
      };

export const useProjectPolygonMetrics = ({ projectUuid, siteUuids, polygonFilter }: UseProjectPolygonMetricsParams) => {
  const isProjectSelected = projectUuid != null;
  const scope = { entityName: "projects" as const, entityUuid: projectUuid ?? undefined };

  const hasSiteFilter = siteUuids.length > 0;
  const hasPolygonFilter = !isEmpty(polygonFilter);

  const projectSummaryProps = { ...scope, enabled: isProjectSelected };
  const sitesSummaryProps = { ...scope, siteUuids, enabled: isProjectSelected && hasSiteFilter };
  const filteredSummaryProps = {
    ...scope,
    siteUuids,
    filter: polygonFilter,
    enabled: isProjectSelected && hasPolygonFilter
  };
  const [, { data: projectSummary }] = useRetainedWhileReloading(
    useSitePolygonSummary(projectSummaryProps),
    projectSummaryProps
  );
  const [, { data: sitesSummary }] = useRetainedWhileReloading(
    useSitePolygonSummary(sitesSummaryProps),
    sitesSummaryProps
  );
  const [, { data: filteredSummary }] = useRetainedWhileReloading(
    useSitePolygonSummary(filteredSummaryProps),
    filteredSummaryProps
  );
  const calcAreaBounds = useMemo(() => toCalcAreaBounds(projectSummary), [projectSummary]);

  return {
    project: toTotals(projectSummary),
    calcAreaBounds,
    sites: hasSiteFilter ? toTotals(sitesSummary) : undefined,
    // With only a site filter active, the filtered totals are the selected sites' totals.
    filtered: hasPolygonFilter ? toTotals(filteredSummary) : hasSiteFilter ? toTotals(sitesSummary) : undefined
  };
};
