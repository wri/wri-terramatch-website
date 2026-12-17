import type MapboxDraw from "@mapbox/mapbox-gl-draw";
import type { AttributionControl, Map as MapboxMap } from "mapbox-gl";
import { useCallback, useEffect, useRef, useState } from "react";

import { mapboxToken } from "@/constants/environment";
import { useMapAreaContext } from "@/context/mapArea.provider";

import { convertToGeoJSON } from "../adapters/geojson";
import {
  completeActivePolygonDraw,
  createDrawPolygonWithUndoMode,
  performPolygonDrawUndo
} from "../drawModes/drawPolygonWithUndoMode";
import { FeatureCollection } from "../GeoJSON";
import {
  CLEAR_DRAFT_DRAW_EVENT,
  shouldIgnorePolygonDrawUndoShortcut,
  UNDO_POLYGON_DRAW_EVENT
} from "../interactions/draftDrawEvents";
import { applyMapDrawingCursor, preloadMapDrawingCursor } from "../interactions/mapDrawingCursor";
import { addFilterOfPolygonsData } from "../layers/polygonLayers";
import type { ControlType } from "../Map.d";
import { BASEMAP_CONFIGS, MapStyle } from "../MapControls/types";
import { applyMapDrawStatusStyles, createMapDrawStyles } from "../mapStyle";

const INITIAL_ZOOM = 2.4;

type UseBaseMapOptions = {
  deferDrawCreateSave?: boolean;
};

export type PolygonGeometryFeature = Pick<GeoJSON.Feature<GeoJSON.Geometry>, "geometry">;

export type MapDrawSaveRecord = {
  uuid?: string;
};

export type MapDrawSaveHandler = (
  geojson: PolygonGeometryFeature[],
  record?: MapDrawSaveRecord
) => void | Promise<void>;

/**
 * The mapbox classes the base map is built from. MapContainer passes them to initMap, so mapbox is only loaded
 * with the map itself and not with every page that calls this hook.
 */
export type MapboxModules = {
  AttributionControl: typeof AttributionControl;
  Map: typeof MapboxMap;
  MapboxDraw: typeof MapboxDraw;
};

export const useBaseMap = (onSave?: MapDrawSaveHandler, record?: MapDrawSaveRecord, options?: UseBaseMapOptions) => {
  const { setIsUserDrawingEnabled, setDraftPolygonGeometry } = useMapAreaContext();
  const deferDrawCreateSave = options?.deferDrawCreateSave === true;

  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<MapboxMap | null>(null);
  const draw = useRef<MapboxDraw | null>(null);

  const [, _forceRerender] = useState(false);

  const onCancel = useCallback(
    (parsedPolygonData: Record<string, string[]> | undefined) => {
      if (map.current != null && draw.current != null) {
        draw.current.deleteAll();
        applyMapDrawStatusStyles(map.current);
        addFilterOfPolygonsData(map.current, parsedPolygonData);
        setDraftPolygonGeometry(undefined);
      }
    },
    [setDraftPolygonGeometry]
  );

  const handleCreateDraw = (featureCollection: FeatureCollection) => {
    const geojson = convertToGeoJSON(featureCollection);
    onSave?.(geojson, record);
  };

  const handleTrashDelete = () => {
    if (draw.current != null) {
      const trashButton = document.querySelector(".mapbox-gl-draw_trash") as HTMLButtonElement | null;
      if (trashButton != null) {
        trashButton.click();
      }
    }
  };

  const handleFirstStyleLoad = useCallback(() => {
    _forceRerender(v => !v);
  }, []);

  useEffect(() => {
    if (deferDrawCreateSave !== true) return;

    const handleClearDraftDraw = () => {
      draw.current?.deleteAll();
      setDraftPolygonGeometry(undefined);
    };

    const handleUndoPolygonDraw = () => {
      if (draw.current?.getMode() !== "draw_polygon") return;
      performPolygonDrawUndo();
    };

    const handleCompletePolygonDraw = (event: KeyboardEvent) => {
      if (event.key !== "Enter" || event.repeat) return;
      if (shouldIgnorePolygonDrawUndoShortcut(event.target)) return;
      if (draw.current?.getMode() !== "draw_polygon") return;
      if (!completeActivePolygonDraw()) return;
      event.preventDefault();
      event.stopPropagation();
    };

    window.addEventListener(CLEAR_DRAFT_DRAW_EVENT, handleClearDraftDraw);
    window.addEventListener(UNDO_POLYGON_DRAW_EVENT, handleUndoPolygonDraw);
    window.addEventListener("keydown", handleCompletePolygonDraw, true);
    return () => {
      window.removeEventListener(CLEAR_DRAFT_DRAW_EVENT, handleClearDraftDraw);
      window.removeEventListener(UNDO_POLYGON_DRAW_EVENT, handleUndoPolygonDraw);
      window.removeEventListener("keydown", handleCompletePolygonDraw, true);
    };
  }, [deferDrawCreateSave, setDraftPolygonGeometry]);

  const initMap = (
    mapbox: MapboxModules,
    useDashboardStyle?: boolean,
    initialStyle?: MapStyle,
    compactAttribution?: boolean
  ) => {
    if (map.current != null) return;

    const requestedStyle =
      initialStyle !== undefined ? initialStyle : useDashboardStyle ? MapStyle.Street : MapStyle.Satellite;
    const styleToUse =
      requestedStyle === MapStyle.GoogleSatellite ? BASEMAP_CONFIGS[MapStyle.GoogleSatellite].style : requestedStyle;

    map.current = new mapbox.Map({
      container: mapContainer.current as HTMLDivElement,
      style: styleToUse,
      zoom: INITIAL_ZOOM,
      minZoom: 2.0,
      accessToken: mapboxToken,
      center: [21.496, 5.456],
      ...(compactAttribution === true ? { attributionControl: false, logoPosition: "bottom-right" } : {})
    });

    if (compactAttribution === true) {
      map.current.addControl(new mapbox.AttributionControl({ compact: true }));
    }

    draw.current = new mapbox.MapboxDraw({
      ...(deferDrawCreateSave === true
        ? {
            modes: {
              ...mapbox.MapboxDraw.modes,
              draw_polygon: createDrawPolygonWithUndoMode(mapbox.MapboxDraw.modes.draw_polygon)
            }
          }
        : {}),
      styles: createMapDrawStyles(),
      controls: {
        point: false,
        line_string: false,
        polygon: false,
        trash: true,
        combine_features: false,
        uncombine_features: false
      }
    });

    const addControlToMap = () => {
      const currentMap = map.current as MapboxMap;
      const currentDraw = draw.current as ControlType;
      if (currentMap.hasControl(currentDraw)) {
        currentMap.removeControl(currentDraw);
      }
      currentMap.addControl(currentDraw, "top-right");
    };

    if (map.current != null && draw.current != null) {
      map.current.on("style.load", handleFirstStyleLoad);

      if (map.current.isStyleLoaded()) {
        handleFirstStyleLoad();
        addControlToMap();
      } else {
        addControlToMap();
      }

      void preloadMapDrawingCursor();

      map.current.on("draw.modechange", (event: { mode: string }) => {
        if (event.mode === "draw_polygon" && map.current != null) {
          applyMapDrawingCursor(map.current);
        }
        if (event.mode === "simple_select") {
          setIsUserDrawingEnabled(false);
        }
      });
      map.current.on("draw.create", (feature: FeatureCollection) => {
        if (deferDrawCreateSave) {
          const geojson = convertToGeoJSON(feature);
          const geometry = geojson[0]?.geometry;
          setDraftPolygonGeometry(geometry as GeoJSON.Geometry | undefined);
          return;
        }

        handleCreateDraw(feature);
        draw.current?.deleteAll();
      });
      map.current.on("draw.delete", () => {
        if (deferDrawCreateSave !== true) return;
        setDraftPolygonGeometry(undefined);

        if (draw.current == null || map.current == null) return;
        if (draw.current.getAll().features.length > 0) return;
        if (draw.current.getMode() === "draw_polygon") {
          applyMapDrawingCursor(map.current);
          return;
        }

        setIsUserDrawingEnabled(true);
        draw.current.changeMode("draw_polygon");
        applyMapDrawingCursor(map.current);
        requestAnimationFrame(() => {
          if (map.current != null) applyMapDrawingCursor(map.current);
        });
      });
    }
  };

  const setStyleLoaded = (_value: boolean) => {};

  return {
    mapContainer,
    map,
    draw,
    onCancel,
    initMap,
    setStyleLoaded,
    handleTrashDelete
  };
};
