import { useT } from "@transifex/react";
import { useCallback, useEffect, useState } from "react";

import { pruneSitePolygonsCache, updateSitePolygonStatusForSelection } from "@/connections/SitePolygons";
import { validatePolygonSelection } from "@/connections/Validation";
import { POLYGON_APPROVED, POLYGON_INFORMATION_REQUIRED } from "@/constants/polygonStatuses";
import { useMapAreaContext } from "@/context/mapArea.provider";
import type { SitePolygonSelectionAttributes } from "@/generated/v3/researchService/researchServiceSchemas";
import ApiSlice from "@/store/apiSlice";
import {
  type PolygonsAnalyticsEntity,
  trackBulkActionCompleted,
  trackPolygonRunValidationClicked
} from "@/utils/polygonAnalytics";

import { usePolygonBackgroundJob } from "../../site/[uuid]/hooks/usePolygonBackgroundJob";
import { toApprovableFilter } from "../utils/polygonSelection";
import type { ApprovableTotals } from "./useApprovableSelectionTotals";

type SelectAllStatusAction = "approve" | "requestInformation";

type UseSelectAllPolygonActionsParams = {
  polygonSelection: SitePolygonSelectionAttributes | undefined;
  selectedCount: number;
  approvableTotals: ApprovableTotals | undefined;
  analyticsEntity: PolygonsAnalyticsEntity;
  clearBulkTableSelection: () => void;
};

export const useSelectAllPolygonActions = ({
  polygonSelection,
  selectedCount,
  approvableTotals,
  analyticsEntity,
  clearBulkTableSelection
}: UseSelectAllPolygonActionsParams) => {
  const t = useT();
  const { invalidatePolygonMapTiles } = useMapAreaContext();
  const runPolygonBackgroundJob = usePolygonBackgroundJob();
  const [pendingStatusAction, setPendingStatusAction] = useState<SelectAllStatusAction | null>(null);

  useEffect(() => {
    if (polygonSelection == null) setPendingStatusAction(null);
  }, [polygonSelection]);

  const runValidation = useCallback(() => {
    if (polygonSelection == null) return;

    trackPolygonRunValidationClicked({ ...analyticsEntity, polygonIds: [] });
    clearBulkTableSelection();
    void runPolygonBackgroundJob({
      job: "validating",
      polygonCount: selectedCount,
      completeLabel: t("Validation Complete"),
      completeCaption: summary =>
        summary == null
          ? undefined
          : t("{passed} passed, {partial} partially passed, {failed} failed", {
              passed: summary.passedPolygons,
              partial: summary.partialPolygons,
              failed: summary.failedPolygons
            }),
      errorLabel: t("Failed to Validate Polygons"),
      run: async () => {
        const summary = await validatePolygonSelection(polygonSelection);
        pruneSitePolygonsCache();
        invalidatePolygonMapTiles();
        trackBulkActionCompleted({ ...analyticsEntity, actionType: "run_validation", polygonCount: selectedCount });
        return summary;
      }
    });
  }, [
    analyticsEntity,
    clearBulkTableSelection,
    invalidatePolygonMapTiles,
    polygonSelection,
    runPolygonBackgroundJob,
    selectedCount,
    t
  ]);

  const openApprove = useCallback(() => setPendingStatusAction("approve"), []);
  const openRequestInformation = useCallback(() => setPendingStatusAction("requestInformation"), []);
  const closeStatusConfirmation = useCallback(() => setPendingStatusAction(null), []);

  const approveSelection = useCallback(
    (comment: string) => {
      const approvableSelection = polygonSelection == null ? null : toApprovableFilter(polygonSelection);
      if (approvableSelection == null || approvableTotals == null || approvableTotals.count === 0) return;

      clearBulkTableSelection();
      void runPolygonBackgroundJob({
        job: "approving",
        polygonCount: approvableTotals.count,
        completeLabel: t("Polygons approved"),
        errorLabel: t("Error Approving Polygons"),
        run: async () => {
          await updateSitePolygonStatusForSelection(approvableSelection, POLYGON_APPROVED, comment);
          ApiSlice.pruneCache("auditStatuses");
          invalidatePolygonMapTiles();
          trackBulkActionCompleted({
            ...analyticsEntity,
            actionType: "approve",
            polygonCount: approvableTotals.count
          });
        }
      });
    },
    [
      analyticsEntity,
      approvableTotals,
      clearBulkTableSelection,
      invalidatePolygonMapTiles,
      polygonSelection,
      runPolygonBackgroundJob,
      t
    ]
  );

  const requestInformationForSelection = useCallback(
    (comment: string) => {
      if (polygonSelection == null) return;

      clearBulkTableSelection();
      void runPolygonBackgroundJob({
        job: "requestingInformation",
        polygonCount: selectedCount,
        completeLabel: t("Information requested"),
        errorLabel: t("Error Requesting Information for Polygons"),
        run: async () => {
          await updateSitePolygonStatusForSelection(polygonSelection, POLYGON_INFORMATION_REQUIRED, comment);
          ApiSlice.pruneCache("auditStatuses");
          invalidatePolygonMapTiles();
          trackBulkActionCompleted({
            ...analyticsEntity,
            actionType: "request_information",
            polygonCount: selectedCount
          });
        }
      });
    },
    [
      analyticsEntity,
      clearBulkTableSelection,
      invalidatePolygonMapTiles,
      polygonSelection,
      runPolygonBackgroundJob,
      selectedCount,
      t
    ]
  );

  return {
    isApproveOpen: pendingStatusAction === "approve",
    isRequestInformationOpen: pendingStatusAction === "requestInformation",
    runValidation,
    openApprove,
    openRequestInformation,
    closeStatusConfirmation,
    approveSelection,
    requestInformationForSelection
  };
};
