import { useT } from "@transifex/react";
import { useCallback, useState } from "react";

import { exportPolygonsCsv, exportPolygonsGeoJson } from "@/connections/GeoJsonExport";
import type { GeoJsonExportAttributes } from "@/generated/v3/researchService/researchServiceSchemas";
import Log from "@/utils/log";
import { trackPolygonDownloaded } from "@/utils/polygonAnalytics";

import { isPolygonBackgroundJob, usePolygonBackgroundJob } from "../../site/[uuid]/hooks/usePolygonBackgroundJob";
import type { PolygonDownloadFormat } from "../../site/[uuid]/hooks/useSitePolygonBulkActions";
import {
  closePolygonProgressToast,
  completePolygonProgressToast,
  getDownloadingPolygonsProgressLabel,
  POLYGON_TOAST_IDS,
  showPolygonErrorToast,
  showPolygonProgressToast
} from "../../site/[uuid]/utils/polygonOperationToasts";

export type PolygonExportScope = Omit<GeoJsonExportAttributes, "format">;

export const usePolygonExport = (projectUuid: string | undefined) => {
  const t = useT();
  const runPolygonBackgroundJob = usePolygonBackgroundJob();
  const [isExporting, setIsExporting] = useState(false);

  const startExport = useCallback(
    async (
      format: PolygonDownloadFormat,
      scope: PolygonExportScope,
      polygonCount: number | undefined,
      onExported?: () => void
    ) => {
      const exportPolygons = async () => {
        await (format === "csv" ? exportPolygonsCsv(scope) : exportPolygonsGeoJson(scope));
        if (projectUuid != null) {
          const singleSiteUuid = scope.siteUuids?.length === 1 ? scope.siteUuids[0] : undefined;
          trackPolygonDownloaded({
            entityUuid: singleSiteUuid ?? projectUuid,
            entityType: singleSiteUuid != null ? "sites" : "projects",
            polygonType: "standard",
            fileFormat: format,
            polygonCount
          });
        }
        onExported?.();
      };

      setIsExporting(true);
      try {
        if (polygonCount != null && isPolygonBackgroundJob(polygonCount)) {
          await runPolygonBackgroundJob({
            job: "downloading",
            polygonCount,
            completeLabel: t("Download Complete"),
            errorLabel: t("Error Downloading Polygons"),
            run: exportPolygons
          });
        } else {
          showPolygonProgressToast(getDownloadingPolygonsProgressLabel(t), POLYGON_TOAST_IDS.downloading);
          try {
            await exportPolygons();
            completePolygonProgressToast(POLYGON_TOAST_IDS.downloading, t("Download Complete"));
          } catch (error) {
            Log.error("Failed to export polygons:", error);
            closePolygonProgressToast(POLYGON_TOAST_IDS.downloading);
            showPolygonErrorToast(t("Error Downloading Polygons"));
          }
        }
      } finally {
        setIsExporting(false);
      }
    },
    [projectUuid, runPolygonBackgroundJob, t]
  );

  return { startExport, isExporting };
};
