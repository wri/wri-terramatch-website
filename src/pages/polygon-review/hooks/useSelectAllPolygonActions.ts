import { useT } from "@transifex/react";
import { useCallback, useState } from "react";

import { pruneSitePolygonsCache, updateSitePolygonStatusForSelection } from "@/connections/SitePolygons";
import { validatePolygonSelection } from "@/connections/Validation";
import { POLYGON_APPROVED, POLYGON_INFORMATION_REQUIRED } from "@/constants/polygonStatuses";
import { useMapAreaContext } from "@/context/mapArea.provider";
import type { SitePolygonSelectionAttributes } from "@/generated/v3/researchService/researchServiceSchemas";
import ApiSlice from "@/store/apiSlice";

import { usePolygonBackgroundJob } from "../../site/[uuid]/hooks/usePolygonBackgroundJob";
import { toApprovableFilter } from "../utils/polygonSelection";
import type { ApprovableTotals } from "./useApprovableSelectionTotals";

export type SelectAllStatusAction = "approve" | "requestInformation";

export type PendingSelectAllStatusChange = {
  action: SelectAllStatusAction;
  selection: SitePolygonSelectionAttributes;
  count: number;
};

const STATUS_BY_ACTION = {
  approve: POLYGON_APPROVED,
  requestInformation: POLYGON_INFORMATION_REQUIRED
} as const;

export const useSelectAllPolygonActions = (
  clearBulkTableSelection: () => void,
  approvableTotals: ApprovableTotals | undefined
) => {
  const t = useT();
  const { invalidatePolygonMapTiles } = useMapAreaContext();
  const runPolygonBackgroundJob = usePolygonBackgroundJob();
  const [pendingStatusChange, setPendingStatusChange] = useState<PendingSelectAllStatusChange | null>(null);

  const runValidation = useCallback(
    (selection: SitePolygonSelectionAttributes, count: number) => {
      clearBulkTableSelection();
      void runPolygonBackgroundJob({
        job: "validating",
        polygonCount: count,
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
          const summary = await validatePolygonSelection(selection);
          pruneSitePolygonsCache();
          invalidatePolygonMapTiles();
          return summary;
        }
      });
    },
    [clearBulkTableSelection, invalidatePolygonMapTiles, runPolygonBackgroundJob, t]
  );

  const openStatusConfirmation = useCallback(
    (action: SelectAllStatusAction, selection: SitePolygonSelectionAttributes, count: number) =>
      setPendingStatusChange({ action, selection, count }),
    []
  );

  const closeStatusConfirmation = useCallback(() => setPendingStatusChange(null), []);

  const confirmStatusChange = useCallback(
    (comment: string) => {
      if (pendingStatusChange == null) return;
      const { action, selection, count } = pendingStatusChange;
      const isApprove = action === "approve";
      const statusSelection = isApprove ? toApprovableFilter(selection) : selection;
      const polygonCount = isApprove ? approvableTotals?.count : count;
      if (statusSelection == null || polygonCount == null || polygonCount === 0) return;

      setPendingStatusChange(null);
      clearBulkTableSelection();
      void runPolygonBackgroundJob({
        job: isApprove ? "approving" : "requestingInformation",
        polygonCount,
        completeLabel: isApprove ? t("Polygons approved") : t("Information requested"),
        errorLabel: isApprove ? t("Error Approving Polygons") : t("Error Requesting Information for Polygons"),
        run: async () => {
          await updateSitePolygonStatusForSelection(statusSelection, STATUS_BY_ACTION[action], comment);
          ApiSlice.pruneCache("auditStatuses");
          invalidatePolygonMapTiles();
        }
      });
    },
    [
      approvableTotals?.count,
      clearBulkTableSelection,
      invalidatePolygonMapTiles,
      pendingStatusChange,
      runPolygonBackgroundJob,
      t
    ]
  );

  return { runValidation, pendingStatusChange, openStatusConfirmation, closeStatusConfirmation, confirmStatusChange };
};
