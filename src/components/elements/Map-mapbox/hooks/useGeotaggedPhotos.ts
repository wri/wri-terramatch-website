import { useCallback, useMemo } from "react";

import { useMapAreaContext } from "@/context/mapArea.provider";
import { usePolygonEditDrawer } from "@/context/polygonEditDrawer.provider";
import type { SitePolygonMapEntryDto } from "@/generated/v3/researchService/researchServiceSchemas";
import { useValueChanged } from "@/hooks/useValueChanged";

import { useChampionsMap } from "../championsMap.context";
import { getPhotoFocus, getVisibleGeotaggedPhotos } from "../geotaggedPhotos";
import type { MapMedia } from "../layers/mediaTypes";

const NO_MEDIA: MapMedia[] = [];
const NO_POLYGONS: SitePolygonMapEntryDto[] = [];
const NO_UUIDS: string[] = [];

type UseGeotaggedPhotosParams = {
  mediaFiles?: MapMedia[];
  mapIndexPolygons?: SitePolygonMapEntryDto[];
  selectedPolygonUuids?: string[];
  alwaysShowPhotosOnMap?: boolean;
  hideMediaOnMap?: boolean;
  isPolygonGeometryLoading?: boolean;
};

export type GeotaggedPhotos = {
  media?: MapMedia[];
  isVisible: boolean;
  count: number;
  toggle: () => void;
};

export const useGeotaggedPhotos = ({
  mediaFiles,
  mapIndexPolygons = NO_POLYGONS,
  selectedPolygonUuids = NO_UUIDS,
  alwaysShowPhotosOnMap = false,
  hideMediaOnMap = false,
  isPolygonGeometryLoading = false
}: UseGeotaggedPhotosParams): GeotaggedPhotos => {
  const championsMap = useChampionsMap();
  const {
    geotaggedPhotosToggledOn,
    setGeotaggedPhotosToggledOn,
    dismissedPhotoSelectionKey,
    setDismissedPhotoSelectionKey
  } = useMapAreaContext();
  const { isOpen: isDrawerOpen, polygon: drawerPolygon } = usePolygonEditDrawer();

  const siteMedia = useMemo(() => (mediaFiles ?? NO_MEDIA).filter(({ siteUuid }) => siteUuid != null), [mediaFiles]);

  const drawerPolygonUuid = drawerPolygon.polygonUuid;
  const drawerSiteUuid = drawerPolygon.sitePolygon?.siteId;
  const focus = useMemo(
    () =>
      getPhotoFocus({
        drawerPolygon: isDrawerOpen ? { polygonUuid: drawerPolygonUuid, siteUuid: drawerSiteUuid } : null,
        selectedPolygonUuids,
        mapIndexPolygons
      }),
    [drawerPolygonUuid, drawerSiteUuid, isDrawerOpen, mapIndexPolygons, selectedPolygonUuids]
  );

  useValueChanged(focus.selectionKey, () => {
    if (dismissedPhotoSelectionKey != null && dismissedPhotoSelectionKey !== focus.selectionKey) {
      setDismissedPhotoSelectionKey(null);
    }
  });

  const championsMedia = useMemo(
    () =>
      getVisibleGeotaggedPhotos({
        siteMedia,
        isToggledOn: geotaggedPhotosToggledOn,
        focus,
        dismissedSelectionKey: dismissedPhotoSelectionKey
      }),
    [dismissedPhotoSelectionKey, focus, geotaggedPhotosToggledOn, siteMedia]
  );

  const isHidden = hideMediaOnMap || isPolygonGeometryLoading;
  const isVisible = !isHidden && (championsMap ? championsMedia.length > 0 : alwaysShowPhotosOnMap);

  const toggle = useCallback(() => {
    if (isVisible) {
      setGeotaggedPhotosToggledOn(false);
      setDismissedPhotoSelectionKey(focus.selectionKey);
    } else {
      setGeotaggedPhotosToggledOn(true);
    }
  }, [focus.selectionKey, isVisible, setDismissedPhotoSelectionKey, setGeotaggedPhotosToggledOn]);

  return {
    media: championsMap && mediaFiles != null ? championsMedia : mediaFiles,
    isVisible,
    count: siteMedia.length,
    toggle
  };
};
