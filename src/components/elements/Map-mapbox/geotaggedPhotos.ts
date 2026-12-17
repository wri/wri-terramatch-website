import type { SitePolygonMapEntryDto } from "@/generated/v3/researchService/researchServiceSchemas";

import type { MapMedia } from "./layers/mediaTypes";

type PolygonSiteEntry = Pick<SitePolygonMapEntryDto, "uuid" | "polygonUuid" | "siteId">;

type PhotoFocusParams = {
  drawerPolygon: { polygonUuid?: string; siteUuid?: string | null } | null;
  selectedPolygonUuids: string[];
  mapIndexPolygons: PolygonSiteEntry[];
};

export type PhotoFocus = { siteUuid: string | null; selectionKey: string | null };

const NO_FOCUS: PhotoFocus = { siteUuid: null, selectionKey: null };

const getSiteUuidByPolygonUuid = (polygons: PolygonSiteEntry[]) => {
  const siteUuids = new Map<string, string>();
  for (const { uuid, polygonUuid, siteId } of polygons) {
    if (siteId == null) continue;
    siteUuids.set(uuid, siteId);
    if (polygonUuid != null) siteUuids.set(polygonUuid, siteId);
  }
  return siteUuids;
};

export const getPhotoFocus = ({
  drawerPolygon,
  selectedPolygonUuids,
  mapIndexPolygons
}: PhotoFocusParams): PhotoFocus => {
  const siteUuidByPolygonUuid = getSiteUuidByPolygonUuid(mapIndexPolygons);

  if (drawerPolygon != null) {
    const { polygonUuid } = drawerPolygon;
    const siteUuid =
      drawerPolygon.siteUuid ?? (polygonUuid == null ? undefined : siteUuidByPolygonUuid.get(polygonUuid));
    return { siteUuid: siteUuid ?? null, selectionKey: `drawer|${polygonUuid ?? ""}` };
  }

  if (selectedPolygonUuids.length === 0) return NO_FOCUS;

  const siteUuids = new Set(selectedPolygonUuids.map(uuid => siteUuidByPolygonUuid.get(uuid)));
  const [siteUuid] = siteUuids;
  return {
    siteUuid: siteUuids.size === 1 && siteUuid != null ? siteUuid : null,
    selectionKey: `rows|${[...selectedPolygonUuids].sort().join(",")}`
  };
};

type GeotaggedPhotosParams = {
  siteMedia: MapMedia[];
  isToggledOn: boolean;
  focus: PhotoFocus;
  dismissedSelectionKey: string | null;
};

export const getVisibleGeotaggedPhotos = ({
  siteMedia,
  isToggledOn,
  focus,
  dismissedSelectionKey
}: GeotaggedPhotosParams): MapMedia[] => {
  if (isToggledOn) return siteMedia;
  if (focus.siteUuid == null || focus.selectionKey === dismissedSelectionKey) return [];
  return siteMedia.filter(({ siteUuid }) => siteUuid === focus.siteUuid);
};
