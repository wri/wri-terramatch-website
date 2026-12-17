import "mapbox-gl/dist/mapbox-gl.css";

import MapboxDraw from "@mapbox/mapbox-gl-draw";
import { useMediaQuery } from "@mui/material";
import { useT } from "@transifex/react";
import { AttributionControl, Map as MapboxMap, Marker } from "mapbox-gl";
import React, {
  createContext,
  DetailedHTMLProps,
  FC,
  HTMLAttributes,
  useEffect,
  useMemo,
  useRef,
  useState
} from "react";
import { ValidationError } from "yup";

import ControlGroup, { ControlMapPosition } from "@/components/elements/Map-mapbox/components/ControlGroup";
import { AdditionalPolygonProperties } from "@/components/elements/Map-mapbox/MapLayers/ShapePropertiesModal";
import { useAnrPlotGeometry } from "@/connections/AnrPlotGeometry";
import { useBoundingBox } from "@/connections/BoundingBox";
import { useAnrMapOverlayOptional } from "@/context/anrMapOverlay.provider";
import { useDashboardContext } from "@/context/dashboard.provider";
import { useLoading } from "@/context/loaderAdmin.provider";
import { useMapAreaContext } from "@/context/mapArea.provider";
import { useModalContext } from "@/context/modal.provider";
import { useNotificationContext } from "@/context/notification.provider";
import { useSitePolygonData } from "@/context/sitePolygon.provider";
import { SitePolygonLightDto, SitePolygonMapEntryDto } from "@/generated/v3/researchService/researchServiceSchemas";
import { useOnMount } from "@/hooks/useOnMount";
import { useRouter } from "@/router/useRouter";

import { addOrUpdateMarkerAndZoom } from "./adapters/markers";
import { ChampionsMapProvider, useChampionsMap } from "./championsMap.context";
import MapCanvas from "./components/MapCanvas";
import MapControlsOverlay from "./components/MapControlsOverlay";
import { PopupMobile } from "./components/PopupMobile";
import { useMapReadiness } from "./core/useMapReadiness";
import { usePolygonTilesLoading } from "./core/usePolygonTilesLoading";
import { BBox } from "./GeoJSON";
import type { MapboxModules } from "./hooks/useBaseMap";
import { useGeotaggedPhotos } from "./hooks/useGeotaggedPhotos";
import { useGoogleSatellite } from "./hooks/useGoogleSatellite";
import { useMapCamera } from "./hooks/useMapCamera";
import { useMapDownload } from "./hooks/useMapDownload";
import { useMapDraw } from "./hooks/useMapDraw";
import { useMapEditFocus } from "./hooks/useMapEditFocus";
import { useMapFullscreen } from "./hooks/useMapFullscreen";
import { useMapLayers } from "./hooks/useMapLayers";
import { useMapMedia } from "./hooks/useMapMedia";
import { useMapOverlapIndicators } from "./hooks/useMapOverlapIndicators";
import { useMapOverlays } from "./hooks/useMapOverlays";
import { useMapPopups } from "./hooks/useMapPopups";
import { useMapProjectMarkers } from "./hooks/useMapProjectMarkers";
import { useMapStyle } from "./hooks/useMapStyle";
import { usePolygonEditFocusStyle } from "./hooks/usePolygonEditFocusStyle";
import {
  usePolygonSelectionZoom,
  usePolygonTableHighlightPointer,
  usePolygonTableHighlightStyle
} from "./hooks/usePolygonTableHighlight";
import { addGeojsonToDraw } from "./interactions/draw";
import { MapMedia } from "./layers/mediaTypes";
import { CrossSiteOverlapPolygon, OverlapPolygonPoint } from "./layers/overlapTypes";
import { buildCrossSiteOverlapFeatureCollection, buildCrossSiteOverlapMarkerPoints } from "./layers/overlayLayers";
import { EMPTY_STATUS_POLYGON_MAP, parsePolygonDataV3 } from "./layers/polygonLayers";
import type { ProjectMarkerPoint } from "./layers/projectMarkerLayer";
import type {
  DashboardGetProjectsData,
  DashboardPopupContext,
  EntityData,
  MapFunctions,
  MobilePopupData,
  OverviewPolygonPopup,
  PolygonCentroid,
  PolygonEntityScope,
  PolygonFromMapState,
  SetPolygonFromMap,
  TooltipType
} from "./Map.d";
import EmptyStateDisplay from "./MapControls/EmptyStateDisplay";
import FilterControl from "./MapControls/FilterControl";
import PolygonCheck from "./MapControls/PolygonCheck";
import { MapStyle } from "./MapControls/types";
import { setViewDetailsSiteUuid } from "./sitePolygonNavigation";

export type { DashboardGetProjectsData, PolygonCentroid };

const MAPBOX_MODULES: MapboxModules = { AttributionControl, Map: MapboxMap, MapboxDraw };

export interface BaseMapProps {
  mapFunctions?: MapFunctions;
  polygonsData?: Record<string, string[]>;
  bbox?: BBox;
  center?: [number, number];
  zoom?: number;
  mapStyle?: MapStyle;
  onStyleChange?: (style: MapStyle) => void;
  showPopups?: boolean;
  showLegend?: boolean;
  hasControls?: boolean;
  entityData?: EntityData;
  mediaFiles?: MapMedia[];
  tooltipType?: TooltipType;
  sitePolygonData?: SitePolygonLightDto[];
  polygonEntityScope?: PolygonEntityScope;
  mapIndexPolygons?: SitePolygonMapEntryDto[];
  mapPolygonsForcedStatus?: string;
  className?: string;
  legendPosition?: ControlMapPosition;
  polygonsExists?: boolean;
  shouldBboxZoom?: boolean;
  skipNextSiteBboxZoomNonce?: number;
  /** Tile cache key from another map; modal can reuse the same Geoserver RND. */
  initialTileVersion?: string;
  /** When it matches current polygon data, skip bumping the tile cache on mount. */
  initialPolygonFingerprint?: string;
  /** Champions (non-admin) map layout and controls; omit or false for the default map. */
  championsMap?: boolean;
  overviewPolygonPopup?: OverviewPolygonPopup;
  polygonTableHighlight?: {
    selectedPolygonUuids: string[];
    onPolygonClickedFromMap?: (uuid: string) => void;
    focusPolygonUuid?: string | null;
    onFocusPolygonConsumed?: () => void;
    validationZoomPolygonUuids?: string[] | null;
    onValidationZoomConsumed?: () => void;
  };
  overlapPolygons?: OverlapPolygonPoint[];
  crossSiteOverlapPolygons?: CrossSiteOverlapPolygon[];
  projectMarkers?: ProjectMarkerPoint[];
  onViewProjectPolygons?: (projectUuid: string) => void;
  autoEditPolygon?: boolean;
  onPolygonTilesLoadingChange?: (value: boolean) => void;
  alwaysShowPhotosOnMap?: boolean;
  hideMediaPopupActions?: boolean;
  hideMediaOnMap?: boolean;
  isPolygonGeometryLoading?: boolean;
}

export interface DashboardMapExtras {
  dashboardMode: "dashboard" | "modal";
  dashboardContext?: DashboardPopupContext;
  centroids?: DashboardGetProjectsData[];
  polygonsCentroids?: PolygonCentroid[];
  selectedLandscapes?: string[];
  projectUUID?: string;
  hasAccess?: boolean;
  setLoader?: (value: boolean) => void;
}

export interface AdminMapExtras {
  status?: boolean;
  validationType?: string;
  polygonChecks?: boolean;
  siteData?: boolean;
  record?: { uuid?: string; projectUuid?: string | null; organisation?: { name?: string } };
  showDownloadPolygons?: boolean;
  setIsLoadingDelayedJob?: (value: boolean) => void;
  isLoadingDelayedJob?: boolean;
  setAlertTitle?: (value: string) => void;
  disabledPolygonPanel?: boolean;
  hideFullscreenControl?: boolean;
  setPolygonFromMap?: SetPolygonFromMap;
  polygonFromMap?: PolygonFromMapState;
  imageGalleryRef?: React.RefObject<HTMLDivElement | null>;
  showViewGallery?: boolean;
}

export interface FormMapExtras {
  formMap?: boolean;
  editable?: boolean;
  geojson?: GeoJSON.FeatureCollection | GeoJSON.Feature | null;
  onGeojsonChange?: (featuresCollection?: GeoJSON.FeatureCollection | null) => void;
  onError?: (hasError: boolean, errors: { [index: string | number]: ValidationError | undefined }) => void;
  onDeleteImage?: (uuid: string) => void;
  additionalPolygonProperties?: AdditionalPolygonProperties;
  captureAdditionalPolygonProperties?: boolean;
  setPolygonFromMap?: SetPolygonFromMap;
  polygonFromMap?: PolygonFromMapState;
}

export interface ReadOnlyMapExtras {
  location?: { lat: number; lng: number } | null;
}

export interface MapProps
  extends Omit<DetailedHTMLProps<HTMLAttributes<HTMLDivElement>, HTMLDivElement>, "onError">,
    BaseMapProps,
    Partial<DashboardMapExtras>,
    AdminMapExtras,
    FormMapExtras,
    ReadOnlyMapExtras {
  showBaseMapControl?: boolean;
}

export const MapEditingContext = createContext({
  isEditing: false,
  setIsEditing: (_value: boolean) => {}
});

type MapContainerInnerProps = Omit<MapProps, "championsMap"> & {
  mapFunctions: NonNullable<MapProps["mapFunctions"]>;
  showBaseMapControl?: boolean;
};

const MapContainerInner: FC<MapContainerInnerProps> = ({
  onError: _onError,
  editable,
  geojson,
  onGeojsonChange: _onGeojsonChange,
  className,
  onDeleteImage: _onDeleteImage,
  hasControls = true,
  additionalPolygonProperties: _additionalPolygonProperties,
  captureAdditionalPolygonProperties: _captureAdditionalPolygonProperties,
  siteData = false,
  status = false,
  validationType = "bulkValidation",
  polygonChecks = false,
  record,
  showPopups = false,
  showLegend = false,
  showDownloadPolygons = false,
  mapFunctions,
  tooltipType = "view",
  polygonsExists = true,
  shouldBboxZoom = true,
  dashboardMode = undefined,
  formMap: isFormMap,
  location,
  entityData,
  imageGalleryRef,
  centroids,
  setIsLoadingDelayedJob,
  isLoadingDelayedJob,
  setAlertTitle,
  showViewGallery = true,
  legendPosition,
  hasAccess,
  dashboardContext,
  disabledPolygonPanel = false,
  hideFullscreenControl = false,
  showBaseMapControl = true,
  ...props
}) => {
  const resizeDebounceTimeoutRef = useRef<number | null>(null);
  const { map, mapContainer, draw, onCancel, initMap } = mapFunctions;
  const championsMap = useChampionsMap();

  const {
    polygonsData,
    polygonsCentroids,
    bbox,
    center,
    zoom,
    mapStyle: mapStyleProp,
    onStyleChange,
    setPolygonFromMap,
    polygonFromMap,
    sitePolygonData,
    polygonEntityScope,
    mapIndexPolygons,
    mapPolygonsForcedStatus,
    selectedLandscapes,
    projectUUID,
    setLoader,
    initialTileVersion,
    initialPolygonFingerprint,
    polygonTableHighlight,
    overlapPolygons,
    crossSiteOverlapPolygons,
    projectMarkers,
    onViewProjectPolygons,
    onPolygonTilesLoadingChange,
    alwaysShowPhotosOnMap,
    hideMediaPopupActions,
    hideMediaOnMap,
    isPolygonGeometryLoading = false,
    overviewPolygonPopup
  } = props;

  const polygonsDataForLayers = useMemo(() => {
    if (mapIndexPolygons != null) {
      return mapIndexPolygons.length === 0
        ? EMPTY_STATUS_POLYGON_MAP
        : parsePolygonDataV3(mapIndexPolygons, mapPolygonsForcedStatus);
    }
    return polygonsData;
  }, [mapIndexPolygons, mapPolygonsForcedStatus, polygonsData]);

  const [isViewingImages, setIsViewingImages] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [mobilePopupData, setMobilePopupData] = useState<MobilePopupData | null>(null);
  const mapMarkerRef = useRef<Marker | null>(null);
  const isMobile = useMediaQuery("(max-width: 1200px)");

  const context = useSitePolygonData();
  const contextMapArea = useMapAreaContext();
  const dashboardContextFromHook = useDashboardContext();
  const { setFilters, dashboardCountries } = dashboardContextFromHook ?? {};

  const resolvedDashboardContext: DashboardPopupContext | undefined =
    dashboardMode != null
      ? {
          dashboardMode,
          setFilters: dashboardContext?.setFilters ?? setFilters,
          dashboardCountries: dashboardContext?.dashboardCountries ?? dashboardCountries
        }
      : undefined;

  const { reloadSiteData } = context ?? {};
  const t = useT();
  const { showLoader, hideLoader } = useLoading();
  const router = useRouter();
  const { openModal, closeModal } = useModalContext();
  const { openNotification } = useNotificationContext();
  const {
    isUserDrawingEnabled,
    selectedPolyVersion,
    editPolygon,
    setEditPolygon,
    setShouldRefetchPolygonData,
    setShouldRefetchMediaData,
    statusSelectedPolygon,
    setStatusSelectedPolygon,
    setPolygonGeometryEdit,
    polygonMapTileNonce,
    selectedPolygonsInCheckbox,
    registerMapboxMap
  } = contextMapArea;

  const anrMapOverlay = useAnrMapOverlayOptional();
  const anrPlotGeometryFetchEnabled =
    anrMapOverlay != null &&
    anrMapOverlay.drawerOpen &&
    anrMapOverlay.anrTabActive &&
    anrMapOverlay.showPlotsOnMap &&
    anrMapOverlay.sitePolygonUuidForApi != null &&
    anrMapOverlay.sitePolygonUuidForApi !== "";

  const [, { data: anrPlotGeometryDto }] = useAnrPlotGeometry({
    sitePolygonUuid: anrMapOverlay?.sitePolygonUuidForApi ?? "",
    enabled: anrPlotGeometryFetchEnabled
  });
  const polygonBbox = useBoundingBox(
    entityData?.entityName === "project-pitch"
      ? { projectPitchUuid: entityData?.entityUUID }
      : { polygonUuid: polygonFromMap?.uuid }
  );

  useOnMount(() => {
    const initialStyle =
      mapStyleProp !== undefined ? mapStyleProp : dashboardMode ? MapStyle.Street : MapStyle.Satellite;
    initMap(MAPBOX_MODULES, !!dashboardMode, initialStyle, championsMap);
    return () => {
      if (mapMarkerRef.current != null) {
        mapMarkerRef.current.remove();
        mapMarkerRef.current = null;
      }
      if (map.current != null) {
        map.current.remove();
        map.current = null;
      }
    };
  });

  useOnMount(() => {
    if (geojson != null && map.current != null && draw.current != null) {
      addGeojsonToDraw(geojson, "", () => {}, draw.current, map.current);
    }
  });

  useOnMount(() => {
    const el = mapContainer.current;
    if (el == null) return;
    const resizeNow = () => {
      map.current?.resize();
    };
    const scheduleResize = () => {
      if (resizeDebounceTimeoutRef.current != null) {
        clearTimeout(resizeDebounceTimeoutRef.current);
      }
      resizeDebounceTimeoutRef.current = window.setTimeout(() => {
        resizeDebounceTimeoutRef.current = null;
        resizeNow();
      }, 22);
    };
    const handleMouseUp = () => {
      if (resizeDebounceTimeoutRef.current != null) {
        clearTimeout(resizeDebounceTimeoutRef.current);
        resizeDebounceTimeoutRef.current = null;
      }
      resizeNow();
    };
    const ro = new ResizeObserver(() => {
      scheduleResize();
    });
    ro.observe(el);
    window.addEventListener("mouseup", handleMouseUp);
    return () => {
      ro.disconnect();
      window.removeEventListener("mouseup", handleMouseUp);
      if (resizeDebounceTimeoutRef.current != null) {
        clearTimeout(resizeDebounceTimeoutRef.current);
        resizeDebounceTimeoutRef.current = null;
      }
    };
  });

  const [mapInstanceForReadiness, setMapInstanceForReadiness] = useState<MapboxMap | null>(null);
  useEffect(() => {
    if (map == null) return;
    const t = window.setInterval(() => {
      setMapInstanceForReadiness(prev => {
        const c = map.current;
        return c === prev ? prev : c;
      });
    }, 100);
    return () => {
      clearInterval(t);
    };
  }, [map]);

  const { styleReady, styleVersion } = useMapReadiness(mapInstanceForReadiness);

  const { currentStyle, handleStyleChange } = useMapStyle({
    map,
    mapStyleProp,
    styleReady,
    projectUUID,
    dashboardMode,
    onStyleChange
  });

  const { sourcesAdded, tileLoadRequestId } = useMapLayers({
    map,
    draw,
    styleReady,
    styleVersion,
    polygonsData: polygonsDataForLayers,
    centroids,
    polygonsCentroids,
    dashboardMode,
    projectUUID,
    hasAccess,
    selectedPolygonsInCheckbox,
    initialTileVersion,
    initialPolygonFingerprint,
    polygonMapTileNonce
  });

  const editFocus = useMapEditFocus({ polygonFromMap, editPolygon });

  usePolygonTableHighlightStyle({
    map,
    styleReady,
    styleVersion,
    sourcesAdded,
    tileLoadRequestId,
    highlight: polygonTableHighlight,
    editFocus
  });

  usePolygonEditFocusStyle({
    map,
    styleReady,
    styleVersion,
    sourcesAdded,
    tileLoadRequestId,
    isEditFocusActive: editFocus.isEditFocusActive,
    editedPolygonUuid: editFocus.editedPolygonUuid
  });

  usePolygonSelectionZoom({
    map,
    styleReady,
    sourcesAdded,
    selectedPolygonUuids: polygonTableHighlight?.selectedPolygonUuids,
    focusPolygonUuid: polygonTableHighlight?.focusPolygonUuid,
    onFocusPolygonConsumed: polygonTableHighlight?.onFocusPolygonConsumed,
    validationZoomPolygonUuids: polygonTableHighlight?.validationZoomPolygonUuids,
    onValidationZoomConsumed: polygonTableHighlight?.onValidationZoomConsumed,
    sitePolygonData
  });

  usePolygonTableHighlightPointer({
    map,
    draw,
    styleReady,
    styleVersion,
    sourcesAdded,
    highlight: polygonTableHighlight,
    editFocus
  });

  useEffect(() => {
    const siteUuid = record?.projectUuid != null ? record.uuid : null;
    setViewDetailsSiteUuid(siteUuid);
    return () => setViewDetailsSiteUuid(null);
  }, [record?.projectUuid, record?.uuid]);

  useMapPopups({
    map,
    draw,
    sourcesAdded,
    showPopups,
    sitePolygonData,
    polygonEntityScope,
    mapIndexPolygons,
    tooltipType,
    isMobile,
    setLoader,
    setPolygonFromMap,
    setShouldRefetchPolygonData,
    setEditPolygon,
    editPolygon,
    setMobilePopupData,
    dashboardContext: resolvedDashboardContext,
    overviewPolygonPopup,
    polygonFromMap
  });

  useEffect(() => {
    if (!sourcesAdded || map.current == null) {
      registerMapboxMap(null);
      return;
    }
    registerMapboxMap(map.current);
    return () => registerMapboxMap(null);
  }, [map, registerMapboxMap, sourcesAdded, styleReady]);

  usePolygonTilesLoading({
    map,
    enabled: siteData === true && onPolygonTilesLoadingChange != null,
    sourcesAdded,
    tileLoadRequestId,
    polygonsData: polygonsDataForLayers,
    bbox,
    shouldBboxZoom,
    isEditFocusActive: editFocus.isEditFocusActive,
    onLoadingChange: onPolygonTilesLoadingChange
  });

  useMapCamera({
    map,
    bbox,
    center,
    zoom,
    hasControls,
    shouldBboxZoom,
    skipNextSiteBboxZoomNonce: props.skipNextSiteBboxZoomNonce,
    polygonFromMap,
    polygonBbox,
    isUserDrawingEnabled,
    isEditing
  });

  const crossSiteOverlapFeatureCollection = useMemo(
    () =>
      crossSiteOverlapPolygons != null && crossSiteOverlapPolygons.length > 0
        ? buildCrossSiteOverlapFeatureCollection(crossSiteOverlapPolygons)
        : null,
    [crossSiteOverlapPolygons]
  );

  const crossSiteOverlapMarkerPoints = useMemo(
    () =>
      crossSiteOverlapPolygons != null && crossSiteOverlapPolygons.length > 0
        ? buildCrossSiteOverlapMarkerPoints(
            crossSiteOverlapPolygons,
            t("This polygon belongs to another site in this project.")
          )
        : [],
    [crossSiteOverlapPolygons, t]
  );

  const overlapPolygonsWithExternal = useMemo(
    () =>
      crossSiteOverlapMarkerPoints.length > 0
        ? [...(overlapPolygons ?? []), ...crossSiteOverlapMarkerPoints]
        : overlapPolygons,
    [overlapPolygons, crossSiteOverlapMarkerPoints]
  );

  useMapOverlays({
    map,
    selectedLandscapes,
    anrMapOverlay,
    anrPlotGeometryDto,
    crossSiteOverlapFeatureCollection,
    styleReady,
    styleVersion,
    sourcesAdded
  });

  const geotaggedPhotos = useGeotaggedPhotos({
    mediaFiles: props.mediaFiles,
    mapIndexPolygons,
    selectedPolygonUuids: polygonTableHighlight?.selectedPolygonUuids,
    alwaysShowPhotosOnMap,
    hideMediaOnMap,
    isPolygonGeometryLoading
  });

  useMapMedia({
    map,
    draw,
    mediaFiles: geotaggedPhotos.media,
    photosVisible: geotaggedPhotos.isVisible,
    styleReady,
    styleVersion,
    entityData,
    t,
    showLoader,
    hideLoader,
    openNotification,
    openModal,
    closeModal,
    setShouldRefetchMediaData,
    router,
    hideMediaPopupActions,
    hideMediaOnMap
  });

  useMapOverlapIndicators({
    map,
    styleReady,
    styleVersion,
    overlapPolygons: overlapPolygonsWithExternal
  });

  useMapProjectMarkers({ map, styleReady, styleVersion, projectMarkers, onViewProjectPolygons });

  const { handleEditPolygon, onSaveEdit, onCancelEdit } = useMapDraw({
    map,
    draw,
    isUserDrawingEnabled,
    formMap: isFormMap,
    polygonFromMap,
    polygonsData: polygonsDataForLayers,
    centroids,
    sitePolygonData,
    selectedPolyVersion,
    onCancel,
    setPolygonFromMap,
    reloadSiteData,
    setShouldRefetchPolygonData,
    statusSelectedPolygon,
    setStatusSelectedPolygon,
    setPolygonGeometryEdit,
    t,
    showLoader,
    hideLoader
  });

  const lastAutoEditPolygonRef = useRef<string | null>(null);
  useEffect(() => {
    const isAutoEditActive =
      props.autoEditPolygon === true && polygonFromMap?.isOpen === true && polygonFromMap.uuid !== "";

    if (!isAutoEditActive) {
      if (lastAutoEditPolygonRef.current != null) {
        setIsEditing(false);
        // Leaving geometry edit (e.g. Geotagged Photos accordion) must clear draw handles
        // and restore the polygon to tile layers without waiting for polygonFromMap sync.
        onCancelEdit();
      }
      lastAutoEditPolygonRef.current = null;
      return;
    }

    const previousUuid = lastAutoEditPolygonRef.current;
    if (previousUuid === polygonFromMap.uuid) {
      return;
    }

    if (previousUuid != null) {
      // Switching directly between two auto-edited polygons without ever closing —
      // polygonFromMap.isOpen stays true throughout, so useMapDraw's cleanup effect
      // never fires here. This is the one case that still needs an explicit cancel
      // to clear the previous polygon's draw feature before the next one is added.
      onCancelEdit();
    }

    lastAutoEditPolygonRef.current = polygonFromMap.uuid;
    setIsEditing(true);
    void handleEditPolygon();
  }, [handleEditPolygon, onCancelEdit, polygonFromMap?.isOpen, polygonFromMap?.uuid, props.autoEditPolygon]);

  const { isFullscreen, toggleFullscreen } = useMapFullscreen({ map });

  const { isDownloadingPolygons, downloadGeoJsonPolygon } = useMapDownload({
    polygonsData: polygonsDataForLayers,
    entityData,
    record,
    t,
    openNotification
  });

  useGoogleSatellite(currentStyle, styleReady, styleVersion, map, mapContainer);

  useEffect(() => {
    if (map.current == null || location == null || location.lat === 0 || location.lng === 0) return;
    mapMarkerRef.current = addOrUpdateMarkerAndZoom(map.current, location, mapMarkerRef.current);
  }, [map, location]);

  return (
    <MapEditingContext.Provider value={{ isEditing, setIsEditing }}>
      <MapCanvas mapContainer={mapContainer} className={className} isFullscreen={isFullscreen}>
        <MapControlsOverlay
          showBaseMapControl={showBaseMapControl}
          hasControls={hasControls}
          draw={{
            handleEditPolygon,
            onSaveEdit,
            onCancelEdit,
            isEditing,
            handleTrashDelete: mapFunctions.handleTrashDelete
          }}
          style={{ map: map.current, currentStyle, handleStyleChange, styleReady }}
          admin={{
            record,
            siteData,
            validationType,
            status,
            isFullscreen,
            setIsLoadingDelayedJob,
            isLoadingDelayedJob,
            setAlertTitle,
            disabledPolygonPanel,
            hideFullscreenControl,
            hideMediaOnMap,
            selectedPolygonsInCheckbox
          }}
          form={{
            formMap: isFormMap,
            editable,
            polygonFromMap,
            setPolygonFromMap,
            viewImages: isViewingImages,
            setViewImages: setIsViewingImages
          }}
          camera={{ map: map.current, center, zoom, bbox, hasControls }}
          gallery={{ dashboardMode, showViewGallery, imageGalleryRef }}
          download={{ showDownloadPolygons, isDownloadingPolygons, downloadGeoJsonPolygon }}
          fullscreen={{ dashboardMode, isFullscreen, toggleFullscreen }}
          geotaggedPhotos={geotaggedPhotos}
        />

        {showLegend ? (
          <ControlGroup
            position={
              disabledPolygonPanel ? "bottom-left" : siteData ? "bottom-left-site" : legendPosition ?? "bottom-left"
            }
            isFullscreen={isFullscreen}
          >
            <FilterControl />
          </ControlGroup>
        ) : null}

        {polygonChecks ? (
          <ControlGroup position="bottom-left" className="bottom-13">
            <PolygonCheck />
          </ControlGroup>
        ) : null}

        {!polygonsExists && !disabledPolygonPanel ? <EmptyStateDisplay /> : null}

        {(isMobile || dashboardMode != null) && mobilePopupData != null ? (
          <PopupMobile
            event={mobilePopupData}
            onClose={() => setMobilePopupData(null)}
            variant={isMobile ? "mobile" : "desktop"}
          />
        ) : null}
      </MapCanvas>
    </MapEditingContext.Provider>
  );
};

export const MapContainer: FC<MapProps> = ({ mapFunctions, championsMap = false, ...rest }) => {
  if (mapFunctions == null) return null;
  return (
    <ChampionsMapProvider championsMap={championsMap}>
      <MapContainerInner mapFunctions={mapFunctions} {...rest} />
    </ChampionsMapProvider>
  );
};

export default MapContainer;
