import { Flex } from "@chakra-ui/react";
import { useT } from "@transifex/react";
import { FC, PropsWithChildren, useCallback, useMemo } from "react";

import { usePolygonTableLockLabel } from "@/context/polygonActionLock.store";
import type { GeoJsonExportAttributes } from "@/generated/v3/researchService/researchServiceSchemas";
import Button from "@/redesignComponents/actions/Buttons/Button/Button";
import MultiActionButton from "@/redesignComponents/actions/Buttons/MultiActionButton/MultiActionButton";
import Tooltip from "@/redesignComponents/actions/Tooltip/Tooltip";
import { DownloadIcon, PlusIcon, UploadIcon } from "@/redesignComponents/foundations/Icons";

import { buildPolygonDownloadMenuOptions } from "../../site/[uuid]/components/polygonDownloadMenuOptions";
import type { PolygonDownloadFormat } from "../../site/[uuid]/hooks/useSitePolygonBulkActions";
import { toPolygonExportFilter } from "../../site/[uuid]/utils/polygonExportFilters";
import { usePolygonExport } from "../hooks/usePolygonExport";

type LockedActionTooltipProps = {
  message?: string;
};

const LockedActionTooltip: FC<PropsWithChildren<LockedActionTooltipProps>> = ({ message, children }) => {
  if (message == null) return <>{children}</>;

  return (
    <Tooltip content={message} position="top">
      {/* Disabled buttons swallow pointer events, so the wrapper receives the hover for the tooltip. */}
      <Flex as="span" className="cursor-not-allowed">
        {children}
      </Flex>
    </Tooltip>
  );
};

type PolygonReviewTableActionsProps = {
  projectUuid?: string;
  projectPolygonCount?: number;
  currentViewPolygonCount?: number;
  siteUuids: string[];
  filter: Partial<GeoJsonExportAttributes>;
  isSingleSiteSelected: boolean;
  isDeletedAuditView: boolean;
  onDrawPolygon: () => void;
  onUpload: () => void;
};

/** Download All (current view / whole project, as CSV or GeoJSON), Upload Monitoring Plots and Add (draw / upload polygons). */
const PolygonReviewTableActions: FC<PolygonReviewTableActionsProps> = ({
  projectUuid,
  projectPolygonCount,
  currentViewPolygonCount,
  siteUuids,
  filter,
  isSingleSiteSelected,
  isDeletedAuditView,
  onDrawPolygon,
  onUpload
}) => {
  const t = useT();
  const isProjectSelected = projectUuid != null;
  const projectLockedMessage = isProjectSelected ? undefined : t("Select a project to download or add polygons");
  const downloadLockedMessage = isProjectSelected ? undefined : t("Select a project or site to download polygons.");
  const addLockedMessage = isSingleSiteSelected ? undefined : t("Select a single site to draw or upload polygons.");
  const isTableLocked = usePolygonTableLockLabel() != null;
  const isAddDisabled = addLockedMessage != null || isTableLocked;

  const { startExport, isExporting } = usePolygonExport(projectUuid);
  const exportWholeProject = useCallback(
    (format: PolygonDownloadFormat) => {
      if (projectUuid != null) void startExport(format, { projectUuids: [projectUuid] }, projectPolygonCount);
    },
    [projectPolygonCount, projectUuid, startExport]
  );
  const exportCurrentView = useCallback(
    (format: PolygonDownloadFormat) => {
      if (projectUuid == null) return;
      // A site filter narrows the project to those sites; the file is still named after the project.
      const sites = siteUuids.length > 0 ? { siteUuids } : undefined;
      void startExport(
        format,
        { projectUuids: [projectUuid], ...sites, ...toPolygonExportFilter(filter) },
        currentViewPolygonCount
      );
    },
    [currentViewPolygonCount, filter, projectUuid, siteUuids, startExport]
  );
  const exportWholeProjectGeoJson = useCallback(() => exportWholeProject("geojson"), [exportWholeProject]);

  const downloadActions = useMemo(() => {
    const formatCount = (count: number | undefined) => count?.toLocaleString() ?? "-";
    return buildPolygonDownloadMenuOptions(t, [
      {
        value: "current",
        title:
          currentViewPolygonCount === 1
            ? t("Current view · 1 polygon")
            : t("Current view · {count} polygons", { count: formatCount(currentViewPolygonCount) }),
        onDownload: exportCurrentView,
        disabled: currentViewPolygonCount === 0
      },
      {
        value: "whole",
        title:
          projectPolygonCount === 1
            ? t("Whole project · 1 polygon")
            : t("Whole project · {count} polygons", { count: formatCount(projectPolygonCount) }),
        onDownload: exportWholeProject
      }
    ]);
  }, [currentViewPolygonCount, exportCurrentView, exportWholeProject, projectPolygonCount, t]);
  const isDownloadDisabled = downloadLockedMessage != null || isExporting;

  return (
    <Flex justify="flex-end" align="center" gap={2}>
      <LockedActionTooltip message={downloadLockedMessage}>
        <MultiActionButton
          className={downloadLockedMessage != null ? "pointer-events-none" : undefined}
          variant="secondary"
          size="small"
          mainActionLabel={t("Download All")}
          mainActionLeftIcon={<DownloadIcon />}
          mainActionOnClick={exportWholeProjectGeoJson}
          otherActions={downloadActions}
          disabled={isDownloadDisabled}
        />
      </LockedActionTooltip>
      <LockedActionTooltip message={projectLockedMessage}>
        <Button className="pointer-events-none" variant="secondary" size="small" leftIcon={<UploadIcon />} disabled>
          {t("Upload Monitoring Plots")}
        </Button>
      </LockedActionTooltip>
      {!isDeletedAuditView && (
        <LockedActionTooltip message={addLockedMessage}>
          <MultiActionButton
            className={isAddDisabled ? "pointer-events-none" : undefined}
            variant="primary"
            size="small"
            mainActionLabel={t("Add")}
            mainActionLeftIcon={<PlusIcon />}
            mainActionOnClick={onDrawPolygon}
            otherActions={[
              { label: t("Draw Polygon"), onClick: onDrawPolygon, value: "draw-polygon" },
              { label: t("Upload"), onClick: onUpload, value: "upload" }
            ]}
            disabled={isAddDisabled}
          />
        </LockedActionTooltip>
      )}
    </Flex>
  );
};

export default PolygonReviewTableActions;
