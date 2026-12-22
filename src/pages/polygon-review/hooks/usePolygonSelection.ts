import { useEffect, useMemo, useState } from "react";

import type {
  SitePolygonLightDto,
  SitePolygonSelectionAttributes
} from "@/generated/v3/researchService/researchServiceSchemas";
import { isNotNull } from "@/utils/array";

import { getPolygonRowId } from "../utils/polygonReviewTableRow";
import { toPolygonSelection } from "../utils/polygonSelection";

type UsePolygonSelectionParams = {
  projectUuid: string | null;
  siteUuids: string[];
  filter: Partial<SitePolygonSelectionAttributes>;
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
}: UsePolygonSelectionParams): SitePolygonSelectionAttributes | undefined => {
  const [sitePolygonUuidsByRowId, setSitePolygonUuidsByRowId] = useState<Map<string, string>>(() => new Map());

  useEffect(() => {
    setSitePolygonUuidsByRowId(current => {
      const unseen = pagePolygons.filter(polygon => !current.has(getPolygonRowId(polygon)));
      if (unseen.length === 0) return current;
      return new Map([...current, ...unseen.map(polygon => [getPolygonRowId(polygon), polygon.uuid] as const)]);
    });
  }, [pagePolygons]);

  return useMemo(() => {
    if (!isAllSelected || projectUuid == null) return undefined;
    const excludeUuids = Array.from(excludedRowIds, id => sitePolygonUuidsByRowId.get(String(id))).filter(isNotNull);
    return toPolygonSelection({ projectUuid, siteUuids, filter, excludeUuids });
  }, [excludedRowIds, filter, isAllSelected, projectUuid, sitePolygonUuidsByRowId, siteUuids]);
};
