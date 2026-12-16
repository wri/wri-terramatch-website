import MapboxDraw from "@mapbox/mapbox-gl-draw";
import { useT } from "@transifex/react";
import { Map as MapboxMap } from "mapbox-gl";
import { MutableRefObject, useCallback, useEffect, useMemo, useRef } from "react";

import { pruneBoundingBoxesCache } from "@/connections/BoundingBox";
import { loadListPolygonVersions } from "@/connections/PolygonVersion";
import { createVersionWithGeometry } from "@/connections/SitePolygons";
import type { PolygonGeometryEditState } from "@/context/mapArea.provider";
import { useMapAreaContext } from "@/context/mapArea.provider";
import { SitePolygonLightDto } from "@/generated/v3/researchService/researchServiceSchemas";
import { isProjectPitchesEntityName } from "@/helpers/entity";
import { useLatestRef } from "@/hooks/useLatestRef";
import { useValueChanged } from "@/hooks/useValueChanged";
import { showToast } from "@/redesignComponents/status/Toast/showToast";
import ApiSlice from "@/store/apiSlice";
import { getPolygonAnalyticsContext, trackPolygonEvent } from "@/utils/ga4";
import Log from "@/utils/log";

import {
  dispatchPolygonDrawCanUndoChanged,
  isPolygonDrawUndoShortcut,
  shouldIgnorePolygonDrawUndoShortcut,
  UNDO_POLYGON_DRAW_EVENT
} from "../interactions/draftDrawEvents";
import {
  addGeojsonToDraw,
  applyMapDrawingCursor,
  drawTemporaryPolygon,
  fetchPolygonGeometry,
  resetMapDrawingCursor,
  updatePolygonProjectGeometry
} from "../interactions/draw";
import { removePopups } from "../interactions/popupCoordinator";
import { DashboardGetProjectsData, PolygonFromMapState } from "../Map.d";
import { applyMapDrawStatusStyles, isPolygonDrawStatus } from "../mapStyle";
import { applyPolygonNeighborDimming } from "./polygonEditFocusStyle";
import { filterPolygonFromLayers } from "./useMapLayers";

type UseMapDrawParams = {
  map: MutableRefObject<MapboxMap | null>;
  draw: MutableRefObject<MapboxDraw | null>;
  isUserDrawingEnabled: boolean;
  formMap?: boolean;
  polygonFromMap?: PolygonFromMapState | null;
  polygonsData?: Record<string, string[]>;
  centroids?: DashboardGetProjectsData[];
  sitePolygonData?: SitePolygonLightDto[];
  selectedPolyVersion?: SitePolygonLightDto;
  onCancel: (polygonsData: any) => void;
  setPolygonFromMap?: any;
  reloadSiteData?: () => any;
  setShouldRefetchPolygonData?: (v: boolean) => void;
  setStatusSelectedPolygon?: (v: string) => void;
  statusSelectedPolygon?: string;
  setPolygonGeometryEdit?: (value: PolygonGeometryEditState | undefined) => void;
  t: typeof useT;
  showLoader: () => void;
  hideLoader: () => void;
};

export function useMapDraw({
  map,
  draw,
  isUserDrawingEnabled,
  formMap,
  polygonFromMap,
  polygonsData,
  centroids,
  sitePolygonData,
  selectedPolyVersion,
  onCancel,
  setPolygonFromMap,
  reloadSiteData,
  setShouldRefetchPolygonData,
  setStatusSelectedPolygon,
  statusSelectedPolygon,
  setPolygonGeometryEdit,
  t,
  showLoader,
  hideLoader
}: UseMapDrawParams) {
  const { draftPolygonGeometry, invalidatePolygonMapTiles } = useMapAreaContext();
  const originalGeometryRef = useRef<GeoJSON.Geometry | null>(null);
  const geometryHistoryRef = useRef<GeoJSON.Geometry[]>([]);
  const isApplyingGeometryUndoRef = useRef(false);
  const editSessionRef = useRef(0);
  const latestPolygonFromMapRef = useLatestRef(polygonFromMap);

  const editDrawStatus = useMemo(() => {
    const rawStatus =
      polygonFromMap?.status ??
      sitePolygonData?.find(polygon => polygon.polygonUuid === polygonFromMap?.uuid)?.status ??
      statusSelectedPolygon;
    return isPolygonDrawStatus(rawStatus) ? rawStatus : undefined;
  }, [polygonFromMap?.status, polygonFromMap?.uuid, sitePolygonData, statusSelectedPolygon]);

  useEffect(() => {
    const currentMap = map.current;
    if (currentMap == null || polygonFromMap?.isOpen !== true || isUserDrawingEnabled || editDrawStatus == null) {
      return;
    }

    const applyEditStatusStyles = () => applyMapDrawStatusStyles(currentMap, editDrawStatus);
    applyEditStatusStyles();
    currentMap.on("styledata", applyEditStatusStyles);
    return () => {
      currentMap.off("styledata", applyEditStatusStyles);
    };
  }, [editDrawStatus, isUserDrawingEnabled, map, polygonFromMap?.isOpen]);

  const serializeGeometry = useCallback((geometry: GeoJSON.Geometry | null | undefined) => {
    return geometry == null ? "" : JSON.stringify(geometry);
  }, []);

  const cloneGeometry = useCallback(
    (geometry: GeoJSON.Geometry): GeoJSON.Geometry => {
      return JSON.parse(serializeGeometry(geometry)) as GeoJSON.Geometry;
    },
    [serializeGeometry]
  );

  const syncGeometryEditCanUndo = useCallback(() => {
    dispatchPolygonDrawCanUndoChanged(geometryHistoryRef.current.length > 1);
  }, []);

  const clearGeometryHistory = useCallback(() => {
    geometryHistoryRef.current = [];
    dispatchPolygonDrawCanUndoChanged(false);
  }, []);

  const resetGeometryHistory = useCallback(
    (geometry: GeoJSON.Geometry) => {
      geometryHistoryRef.current = [cloneGeometry(geometry)];
      syncGeometryEditCanUndo();
    },
    [cloneGeometry, syncGeometryEditCanUndo]
  );

  const pushGeometryHistory = useCallback(
    (geometry: GeoJSON.Geometry) => {
      if (isApplyingGeometryUndoRef.current) return;

      const history = geometryHistoryRef.current;
      const serialized = serializeGeometry(geometry);
      if (history.length > 0 && serializeGeometry(history[history.length - 1]) === serialized) {
        return;
      }

      history.push(cloneGeometry(geometry));
      syncGeometryEditCanUndo();
    },
    [cloneGeometry, serializeGeometry, syncGeometryEditCanUndo]
  );

  const applyGeometryToDraw = useCallback(
    (geometry: GeoJSON.Geometry) => {
      if (draw.current == null) return;

      const feature = draw.current.getAll().features[0];
      if (feature?.id == null) return;

      draw.current.set({
        type: "FeatureCollection",
        features: [{ ...feature, geometry }]
      });
    },
    [draw]
  );

  const updatePolygonGeometryEditState = useCallback(
    (currentGeometry: GeoJSON.Geometry) => {
      const polygonUuid = polygonFromMap?.uuid;
      if (polygonUuid == null || polygonUuid === "" || setPolygonGeometryEdit == null) return;

      const originalGeometry = originalGeometryRef.current;
      setPolygonGeometryEdit({
        polygonUuid,
        originalGeometry,
        currentGeometry,
        isDirty: serializeGeometry(originalGeometry) !== serializeGeometry(currentGeometry)
      });
    },
    [polygonFromMap?.uuid, serializeGeometry, setPolygonGeometryEdit]
  );

  const performGeometryEditUndo = useCallback((): boolean => {
    const history = geometryHistoryRef.current;
    if (history.length <= 1 || draw.current == null) return false;

    history.pop();
    const previousGeometry = history[history.length - 1];

    isApplyingGeometryUndoRef.current = true;
    applyGeometryToDraw(previousGeometry);
    updatePolygonGeometryEditState(previousGeometry);
    isApplyingGeometryUndoRef.current = false;
    syncGeometryEditCanUndo();
    return true;
  }, [applyGeometryToDraw, draw, syncGeometryEditCanUndo, updatePolygonGeometryEditState]);

  useEffect(() => {
    const currentMap = map.current;
    if (currentMap == null || setPolygonGeometryEdit == null) return;

    const updateCurrentGeometry = () => {
      const polygonUuid = polygonFromMap?.uuid;
      if (polygonUuid == null || polygonUuid === "") return;

      const currentGeometry = draw.current?.getAll().features[0]?.geometry as GeoJSON.Geometry | undefined;
      if (currentGeometry == null) return;

      pushGeometryHistory(currentGeometry);
      updatePolygonGeometryEditState(currentGeometry);
    };

    currentMap.on("draw.update", updateCurrentGeometry);
    currentMap.on("draw.delete", updateCurrentGeometry);

    return () => {
      currentMap.off("draw.update", updateCurrentGeometry);
      currentMap.off("draw.delete", updateCurrentGeometry);
    };
  }, [draw, map, polygonFromMap?.uuid, pushGeometryHistory, setPolygonGeometryEdit, updatePolygonGeometryEditState]);

  useEffect(() => {
    const handleUndoPolygonDraw = () => {
      if (draw.current?.getMode() === "draw_polygon") return;
      performGeometryEditUndo();
    };

    window.addEventListener(UNDO_POLYGON_DRAW_EVENT, handleUndoPolygonDraw);
    return () => {
      window.removeEventListener(UNDO_POLYGON_DRAW_EVENT, handleUndoPolygonDraw);
    };
  }, [draw, performGeometryEditUndo]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (!isPolygonDrawUndoShortcut(event) || shouldIgnorePolygonDrawUndoShortcut(event.target)) {
        return;
      }
      if (draw.current?.getMode() === "draw_polygon") return;
      if (polygonFromMap?.uuid == null || polygonFromMap.uuid === "") return;
      if (geometryHistoryRef.current.length <= 1) return;

      event.preventDefault();
      performGeometryEditUndo();
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [draw, performGeometryEditUndo, polygonFromMap?.uuid]);

  useEffect(() => {
    if (polygonFromMap?.isOpen === true) return;
    // New-polygon create flow keeps polygonFromMap closed while the edit drawer is open.
    if (isUserDrawingEnabled) return;
    if (draftPolygonGeometry != null) return;
    if (draw.current == null) return;

    onCancel(polygonsData);
    originalGeometryRef.current = null;
    clearGeometryHistory();
    setPolygonGeometryEdit?.(undefined);
    editSessionRef.current += 1;
  }, [
    clearGeometryHistory,
    draftPolygonGeometry,
    draw,
    isUserDrawingEnabled,
    onCancel,
    polygonFromMap?.isOpen,
    polygonsData,
    setPolygonGeometryEdit
  ]);

  useValueChanged(isUserDrawingEnabled, () => {
    if (map.current == null || draw.current == null) return;
    if (isUserDrawingEnabled) {
      applyMapDrawStatusStyles(map.current);
      applyMapDrawingCursor(map.current);
      draw.current.changeMode("draw_polygon");
      applyMapDrawingCursor(map.current);
      requestAnimationFrame(() => {
        if (map.current != null) applyMapDrawingCursor(map.current);
      });
    } else {
      draw.current.changeMode("simple_select");
      resetMapDrawingCursor(map.current);
    }
  });

  useValueChanged(selectedPolyVersion, () => {
    if (map.current == null) return;
    const m = map.current;
    if (m.getLayer("temp-polygon-source-line") != null) m.removeLayer("temp-polygon-source-line");
    if (m.getLayer("temp-polygon-source") != null) m.removeLayer("temp-polygon-source");
    if (m.getSource("temp-polygon-source") != null) m.removeSource("temp-polygon-source");
    const polygonUuid = selectedPolyVersion?.polygonUuid ?? null;
    if (selectedPolyVersion != null && polygonUuid != null) {
      fetchPolygonGeometry(polygonUuid).then(geometry => {
        if (geometry != null && map.current != null) {
          drawTemporaryPolygon(geometry, () => {}, map.current, selectedPolyVersion);
        }
      });
    }
  });

  const handleEditPolygon = useCallback(async () => {
    if (map.current == null) return;
    removePopups(map.current, "POLYGON");

    const polygonuuid = polygonFromMap?.uuid ?? "";
    const canEdit = formMap ? polygonuuid !== "" : polygonFromMap?.isOpen === true && polygonuuid !== "";

    if (!canEdit) {
      showToast({
        label: t("Select a Polygon"),
        caption: t("Click a polygon on the map before editing."),
        type: "warning",
        placement: "bottom",
        duration: 5000
      });
      return;
    }

    const editSession = ++editSessionRef.current;

    const isProjectPolygon = isProjectPitchesEntityName(polygonFromMap?.entityName ?? "");
    const projectPitchUuid = polygonFromMap?.projectPitchUuid;

    try {
      const geometry = await fetchPolygonGeometry(polygonuuid, true, isProjectPolygon ? projectPitchUuid : undefined);
      if (geometry == null) {
        showToast({
          label: t("No geometry found for polygon. The polygon may have been deleted."),
          type: "error",
          placement: "bottom",
          duration: 5000
        });
        return;
      }

      const editIsStale =
        editSession !== editSessionRef.current ||
        latestPolygonFromMapRef.current?.uuid !== polygonuuid ||
        (formMap !== true && latestPolygonFromMapRef.current?.isOpen !== true);
      if (editIsStale) {
        return;
      }

      if (map.current != null && draw.current != null) {
        filterPolygonFromLayers(polygonuuid, polygonsData, map.current);
        applyPolygonNeighborDimming(map.current, true, polygonuuid);
        originalGeometryRef.current = geometry;
        resetGeometryHistory(geometry);
        setPolygonGeometryEdit?.({
          polygonUuid: polygonuuid,
          originalGeometry: geometry,
          currentGeometry: geometry,
          isDirty: false
        });
        addGeojsonToDraw(geometry, polygonuuid, () => {}, draw.current, map.current, editDrawStatus);
      }
    } catch (error) {
      Log.error("Error fetching polygon geometry:", error);
      showToast({
        label: t("Failed to load polygon geometry. Please try again."),
        type: "error",
        placement: "bottom",
        duration: 5000
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    polygonFromMap?.isOpen,
    polygonFromMap?.uuid,
    polygonFromMap?.entityName,
    polygonFromMap?.projectPitchUuid,
    polygonsData,
    editDrawStatus,
    formMap
  ]);

  const onSaveEdit = useCallback(async () => {
    if (map.current == null || draw.current == null) return;
    const geojson = draw.current.getAll();
    if (geojson == null || polygonFromMap?.uuid == null || polygonFromMap.uuid === "") return;

    const feature = geojson.features[0];

    if (formMap) {
      try {
        showLoader();
        const projectPitchUuid = polygonFromMap.projectPitchUuid;
        await updatePolygonProjectGeometry([feature], polygonFromMap.uuid, reloadSiteData);

        if (draw.current) {
          draw.current.deleteAll();
          draw.current.changeMode("simple_select");
        }
        resetMapDrawingCursor(map.current);
        onCancel(polygonsData);
        invalidatePolygonMapTiles();
        if (projectPitchUuid != null) {
          ApiSlice.pruneCache("geojsonExports", [projectPitchUuid]);
          ApiSlice.pruneCache("projectPolygons", [projectPitchUuid]);
          ApiSlice.pruneCache("boundingBoxes", [projectPitchUuid]);
        } else {
          ApiSlice.pruneCache("projectPolygons");
          ApiSlice.pruneCache("boundingBoxes");
        }
        pruneBoundingBoxesCache();
        originalGeometryRef.current = null;
        clearGeometryHistory();
        setPolygonGeometryEdit?.(undefined);
        showToast({
          label: t("Project polygon updated successfully."),
          type: "success",
          placement: "bottom",
          duration: 5000
        });
        trackPolygonEvent("polygon_shape_edited", {
          ...getPolygonAnalyticsContext({
            entityType: polygonFromMap?.entityName,
            entityId: polygonFromMap?.projectPitchUuid ?? polygonFromMap?.uuid
          }),
          polygon_id: polygonFromMap.uuid
        });
      } catch (e: any) {
        showToast({
          label: e?.message ?? t("Please try again later."),
          type: "error",
          placement: "bottom",
          duration: 5000
        });
      } finally {
        hideLoader();
      }
      return;
    }

    const selectedPolygon = sitePolygonData?.find(item => item.polygonUuid === polygonFromMap.uuid);
    if (selectedPolygon?.primaryUuid == null) {
      showToast({ label: t("Missing polygon information"), type: "error", placement: "bottom", duration: 5000 });
      return;
    }

    try {
      showLoader();
      const siteId = selectedPolygon.siteId;
      if (siteId == null || siteId === "") throw new Error("Missing siteId for polygon");

      await createVersionWithGeometry(selectedPolygon.primaryUuid, "Updated geometry", {
        type: "Feature",
        geometry: feature.geometry,
        properties: { siteId }
      });

      if (selectedPolygon.polygonUuid != null) {
        await ApiSlice.pruneCache("sitePolygons", [selectedPolygon.polygonUuid]);
      }
      pruneBoundingBoxesCache();

      const polygonVersionResponse = await loadListPolygonVersions({ uuid: selectedPolygon.primaryUuid });
      const polygonActive = polygonVersionResponse?.data?.find((item: SitePolygonLightDto) => item.isActive);

      reloadSiteData?.();
      setPolygonFromMap?.({ isOpen: true, uuid: polygonActive?.polygonUuid as string });
      setStatusSelectedPolygon?.(polygonActive?.status as string);
      draw.current?.deleteAll();
      originalGeometryRef.current = null;
      clearGeometryHistory();
      setPolygonGeometryEdit?.(undefined);

      setShouldRefetchPolygonData?.(true);
      showToast({
        label: t("Site polygon version created successfully."),
        type: "success",
        placement: "bottom",
        duration: 5000
      });
      trackPolygonEvent("polygon_shape_edited", {
        ...getPolygonAnalyticsContext({
          entityType: "site",
          entityId: selectedPolygon.siteId
        }),
        polygon_id: polygonFromMap.uuid
      });
    } catch (e: any) {
      showToast({
        label: e?.message ?? t("Please try again later."),
        type: "error",
        placement: "bottom",
        duration: 5000
      });
    } finally {
      hideLoader();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    polygonFromMap?.uuid,
    polygonFromMap?.entityName,
    polygonFromMap?.projectPitchUuid,
    formMap,
    sitePolygonData,
    centroids
  ]);

  const onCancelEdit = useCallback(() => {
    editSessionRef.current += 1;
    onCancel(polygonsData);
    if (formMap) {
      invalidatePolygonMapTiles();
    }
    originalGeometryRef.current = null;
    clearGeometryHistory();
    setPolygonGeometryEdit?.(undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clearGeometryHistory, formMap, invalidatePolygonMapTiles, polygonsData, setPolygonGeometryEdit]);

  return { handleEditPolygon, onSaveEdit, onCancelEdit };
}
