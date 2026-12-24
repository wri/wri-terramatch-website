import { useEffect, useMemo, useState } from "react";

import type {
  SitePolygonLightDto,
  SitePolygonSelectionAttributes
} from "@/generated/v3/researchService/researchServiceSchemas";
import { isNotNull } from "@/utils/array";

import { getPolygonRowId } from "../utils/polygonReviewTableRow";
import { type PolygonSelectionFilter, toPolygonSelection } from "../utils/polygonSelection";
import { useApprovableSelectionTotals } from "./useApprovableSelectionTotals";

type UsePolygonSelectionParams = {
  projectUuid: string | null;
  siteUuids: string[];
  filter: PolygonSelectionFilter;
  pagePolygons: SitePolygonLightDto[];
  isAllSelected: boolean;
  excludedRowIds: Set<string | number>;
};

export const usePolygonSelection = ({
  projectUuid,
  siteUuids,
  filter,
  pagePolygons,
  isAllSelected,
  excludedRowIds
}: UsePolygonSelectionParams) => {
  const [polygonsByRowId, setPolygonsByRowId] = useState<Map<string, SitePolygonLightDto>>(() => new Map());

  useEffect(() => {
    setPolygonsByRowId(current => {
      const changed = pagePolygons.filter(polygon => current.get(getPolygonRowId(polygon)) !== polygon);
      if (changed.length === 0) return current;
      return new Map([...current, ...changed.map(polygon => [getPolygonRowId(polygon), polygon] as const)]);
    });
  }, [pagePolygons]);

  const excludedPolygons = useMemo(
    () => Array.from(excludedRowIds, id => polygonsByRowId.get(String(id))).filter(isNotNull),
    [excludedRowIds, polygonsByRowId]
  );

  const polygonSelection = useMemo((): SitePolygonSelectionAttributes | undefined => {
    if (!isAllSelected || projectUuid == null) return undefined;
    const excludeUuids = excludedPolygons.map(({ uuid }) => uuid);
    return toPolygonSelection({ projectUuid, siteUuids, filter, excludeUuids });
  }, [excludedPolygons, filter, isAllSelected, projectUuid, siteUuids]);

  const approvableTotals = useApprovableSelectionTotals({
    projectUuid,
    siteUuids,
    filter,
    isAllSelected,
    excludedPolygons
  });

  return { polygonSelection, approvableTotals, excludedPolygons };
};
