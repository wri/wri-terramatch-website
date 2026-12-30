import type { FC } from "react";

import ControlGroup from "@/components/elements/Map-mapbox/components/ControlGroup";
import Icon, { IconNames } from "@/components/extensive/Icon/Icon";
import { usePolygonEditDrawer } from "@/context/polygonEditDrawer.provider";

import CheckIndividualPolygonControl from "../MapControls/CheckIndividualPolygonControl";
import CheckPolygonControl from "../MapControls/CheckPolygonControl";
import EditControl from "../MapControls/EditControl";
import { GeotaggedPhotosControl } from "../MapControls/GeotaggedPhotosControl";
import ImageControl from "../MapControls/ImageControl";
import { PolygonHandler } from "../MapControls/PolygonHandler";
import PolygonModifier from "../MapControls/PolygonModifier";
import ProcessBulkPolygonsControl from "../MapControls/ProcessBulkPolygonsControl";
import { StyleControl } from "../MapControls/StyleControl";
import TrashButton from "../MapControls/TrashButton";
import ViewImageGalleryButton from "../MapControls/ViewImageGalleryButton";
import { ZoomControl } from "../MapControls/ZoomControl";
import type { MapControlsOverlayProps } from "./MapControlsOverlay.types";

/** Champions (non-admin) map controls: redesign spacing, legend, style tabs, and combined zoom/fullscreen. */
const MapControlsOverlayChampions: FC<MapControlsOverlayProps> = ({
  hasControls,
  draw,
  style,
  admin,
  form,
  camera,
  gallery,
  download,
  fullscreen,
  geotaggedPhotos,
  showBaseMapControl = true
}: MapControlsOverlayProps) => {
  const {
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
  } = admin;
  const {
    formMap: isFormMap,
    editable,
    polygonFromMap,
    setPolygonFromMap,
    viewImages: isViewingImages,
    setViewImages
  } = form;
  const { map } = camera;
  const { dashboardMode, showViewGallery, imageGalleryRef } = gallery;
  const { showDownloadPolygons, isDownloadingPolygons, downloadGeoJsonPolygon } = download;
  const { isEditing, handleEditPolygon, onSaveEdit, onCancelEdit, handleTrashDelete } = draw;
  const { toggleFullscreen } = fullscreen;
  const { currentStyle, handleStyleChange, styleReady } = style;
  const { isOpen: isPolygonEditDrawerOpen } = usePolygonEditDrawer();
  const showTrashButton = isEditing && !isPolygonEditDrawerOpen;

  return (
    <>
      {showDownloadPolygons ? (
        <ControlGroup position="top-right">
          <button
            type="button"
            className="shadow-lg z-10 flex h-10 w-56 items-center justify-center gap-2 rounded border border-neutral-175 bg-white p-2.5 text-darkCustom-100 hover:bg-neutral-200 disabled:cursor-not-allowed disabled:opacity-50"
            onClick={downloadGeoJsonPolygon}
            disabled={isDownloadingPolygons}
          >
            {isDownloadingPolygons ? (
              <Icon name={IconNames.SPINNER} className="h-5 w-5 animate-spin lg:h-6 lg:w-6" />
            ) : (
              <Icon name={IconNames.DOWNLOAD} className="h-5 w-5 lg:h-6 lg:w-6" />
            )}
            <span>{isDownloadingPolygons ? "Downloading..." : "Download Polygons"}</span>
          </button>
        </ControlGroup>
      ) : null}

      {hasControls ? (
        <>
          {polygonFromMap?.isOpen && !isFormMap && !disabledPolygonPanel ? (
            <ControlGroup position={siteData ? "top-centerSite" : "top-center"}>
              <EditControl onClick={handleEditPolygon} onSave={onSaveEdit} onCancel={onCancelEdit} />
            </ControlGroup>
          ) : null}

          {selectedPolygonsInCheckbox.length > 0 && !disabledPolygonPanel ? (
            <ControlGroup position={siteData ? "top-centerSite" : "top-centerPolygonsInCheckbox"}>
              <ProcessBulkPolygonsControl
                entityData={record}
                setIsLoadingDelayedJob={setIsLoadingDelayedJob}
                isLoadingDelayedJob={isLoadingDelayedJob}
                setAlertTitle={setAlertTitle}
              />
            </ControlGroup>
          ) : null}

          {dashboardMode !== "dashboard" &&
          dashboardMode !== "modal" &&
          styleReady &&
          map != null &&
          showBaseMapControl ? (
            <ControlGroup position="top-right">
              <StyleControl map={map} currentStyle={currentStyle} setCurrentStyle={handleStyleChange} />
            </ControlGroup>
          ) : null}

          {dashboardMode === "modal" && map != null ? (
            <ControlGroup position="top-right" className="!top-5 z-[19]">
              <StyleControl map={map} currentStyle={currentStyle} setCurrentStyle={handleStyleChange} />
            </ControlGroup>
          ) : null}

          <ControlGroup position="bottom-right" className="z-[19] gap-2">
            {!hideMediaOnMap ? <GeotaggedPhotosControl {...geotaggedPhotos} /> : null}
            <ZoomControl
              map={map}
              isFullscreen={isFullscreen}
              toggleFullscreen={toggleFullscreen}
              showFullscreenControl={!hideFullscreenControl}
            />
          </ControlGroup>

          {record?.uuid != null && validationType === "bulkValidation" && !disabledPolygonPanel ? (
            <ControlGroup position={siteData ? "top-left-site" : "top-left"} isFullscreen={isFullscreen}>
              <CheckPolygonControl
                siteRecord={record.uuid != null ? { ...record, uuid: record.uuid } : undefined}
                polygonCheck={!siteData}
                setIsLoadingDelayedJob={setIsLoadingDelayedJob}
                isLoadingDelayedJob={isLoadingDelayedJob}
                setAlertTitle={setAlertTitle}
              />
            </ControlGroup>
          ) : null}

          {isFormMap ? (
            <>
              <ControlGroup position="top-left">
                <PolygonHandler />
              </ControlGroup>
              <ControlGroup position="top-right" className="top-[17rem]">
                <PolygonModifier
                  polygonFromMap={polygonFromMap}
                  setPolygonFromMap={setPolygonFromMap}
                  onClick={handleEditPolygon}
                  onSave={onSaveEdit}
                  onCancel={onCancelEdit}
                />
              </ControlGroup>
            </>
          ) : null}

          {status != null && status && validationType === "individualValidation" && !disabledPolygonPanel ? (
            <ControlGroup position={siteData ? "top-left-site" : "top-left"}>
              <CheckIndividualPolygonControl viewRequestSupport={!siteData} />
            </ControlGroup>
          ) : null}

          {isViewingImages ? (
            <ControlGroup position={siteData ? "bottom-left-site" : "bottom-left"}>
              <ImageControl viewImages={isViewingImages} setViewImages={setViewImages} />
            </ControlGroup>
          ) : null}

          {!editable && !isViewingImages ? (
            <ControlGroup position={siteData ? "bottom-left-site" : "bottom-left"} />
          ) : null}

          {showTrashButton ? (
            <ControlGroup position="top-right" className="top-[272px]">
              <TrashButton onClick={handleTrashDelete} />
            </ControlGroup>
          ) : null}

          {isFormMap !== true && showViewGallery ? (
            <ControlGroup position="bottom-right" className="bottom-8 flex flex-row gap-2 mobile:hidden">
              {dashboardMode === "dashboard" && styleReady && map != null && (
                <StyleControl map={map} currentStyle={currentStyle} setCurrentStyle={handleStyleChange} />
              )}
              {dashboardMode !== "dashboard" && dashboardMode !== "modal" && !disabledPolygonPanel && (
                <ViewImageGalleryButton imageGalleryRef={imageGalleryRef} />
              )}
            </ControlGroup>
          ) : null}
        </>
      ) : null}
    </>
  );
};

export default MapControlsOverlayChampions;
