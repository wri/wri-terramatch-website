import { isEmpty } from "lodash";
import { useMemo } from "react";

import {
  type PolygonEntityScopeProps,
  useSitePolygonMapIndex,
  useSitePolygons,
  useSitePolygonSummary
} from "@/connections/SitePolygons";
import type { SitePolygonsIndexQueryParams } from "@/generated/v3/researchService/researchServiceComponents";
import { useRetainedWhileReloading } from "@/hooks/useRetainedWhileReloading";
import { PolygonMetricTotals, toTotals } from "@/pages/polygon-review/hooks/useProjectPolygonMetrics";

import { toCalcAreaBounds } from "../components/polygonFilter.constants";
import { getDisturbancePolygonUuids, getMapPolygonUuids } from "../utils/sitePolygonsWorkspace.utils";

type UseSitePolygonWorkspaceDataParams = Required<Pick<PolygonEntityScopeProps, "entityName" | "entityUuid">> & {
  filter: Partial<SitePolygonsIndexQueryParams>;
  pageNumber: number;
  pageSize: number;
  sortField?: string;
  sortDirection?: "ASC" | "DESC";
};

/** Loads the table page, map index and summary for the polygons in one entity scope. */
export const useSitePolygonWorkspaceData = ({
  entityName,
  entityUuid,
  filter,
  pageNumber,
  pageSize,
  sortField,
  sortDirection
}: UseSitePolygonWorkspaceDataParams) => {
  const scope = { entityName, entityUuid, enabled: entityUuid !== "", filter };

  const tablePolygonsProps = { ...scope, pageNumber, pageSize, sortField, sortDirection };
  const [tablePolygonsLoaded, { data: tablePolygonsPageData, indexTotal, loadFailure }] = useRetainedWhileReloading(
    useSitePolygons(tablePolygonsProps),
    tablePolygonsProps
  );
  const [mapIndexLoaded, { data: mapIndex }] = useSitePolygonMapIndex(scope);
  const [, { data: summaryData }] = useRetainedWhileReloading(useSitePolygonSummary(scope), scope);
  const unfilteredSummaryProps = { entityName, entityUuid, enabled: scope.enabled };
  const [, { data: unfilteredSummaryData }] = useRetainedWhileReloading(
    useSitePolygonSummary(unfilteredSummaryProps),
    unfilteredSummaryProps
  );

  const mapPolygons = useMemo(() => mapIndex?.polygons ?? [], [mapIndex?.polygons]);

  const mapPolygonUuids = useMemo(() => getMapPolygonUuids(mapPolygons), [mapPolygons]);

  const disturbancePolygonUuids = useMemo(() => getDisturbancePolygonUuids(mapPolygons), [mapPolygons]);

  const calcAreaBounds = useMemo(() => toCalcAreaBounds(unfilteredSummaryData), [unfilteredSummaryData]);

  const totals = useMemo(() => toTotals(unfilteredSummaryData), [unfilteredSummaryData]);
  const filteredTotals = useMemo<PolygonMetricTotals | null | undefined>(
    () => (isEmpty(filter) ? undefined : toTotals(summaryData)),
    [filter, summaryData]
  );

  return {
    tablePolygonsLoaded,
    tablePolygonsPageData,
    tableTotalItems: indexTotal ?? 0,
    polygonLoadError: loadFailure,
    mapIndexLoaded,
    mapPolygons,
    mapPolygonTotal: mapIndex?.total ?? 0,
    mapPolygonUuids,
    disturbancePolygonUuids,
    totalTreesPlanted: totals?.treesPlanted ?? 0,
    totalRestorationAreaHa: totals?.restorationAreaHa ?? 0,
    filteredTotals,
    // Filtered count, so "Download All" for the whole entity reports the same polygons the download exports.
    wholeEntityTotal: summaryData?.totalPolygons ?? 0,
    calcAreaBounds
  };
};
