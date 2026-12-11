import { useCallback, useMemo } from "react";

import type { SitePolygonLightDto } from "@/generated/v3/researchService/researchServiceSchemas";
import { type PolygonAnalyticsEntityName, getPolygonsAnalyticsEntity } from "@/utils/polygonAnalytics";

/** Resolves the analytics entity of polygons given their site polygon or geometry UUIDs. */
export const usePolygonsAnalyticsEntity = (
  entityName: PolygonAnalyticsEntityName,
  entityUuid: string,
  polygonsData: SitePolygonLightDto[]
) => {
  const siteUuidByPolygonUuid = useMemo(() => {
    const siteUuids = new Map<string, string | null>();
    for (const { uuid, polygonUuid, siteId } of polygonsData) {
      siteUuids.set(uuid, siteId);
      if (polygonUuid != null) siteUuids.set(polygonUuid, siteId);
    }
    return siteUuids;
  }, [polygonsData]);

  return useCallback(
    (polygonUuids: string[]) =>
      getPolygonsAnalyticsEntity(
        entityName,
        entityUuid,
        polygonUuids.map(polygonUuid => siteUuidByPolygonUuid.get(polygonUuid))
      ),
    [entityName, entityUuid, siteUuidByPolygonUuid]
  );
};
