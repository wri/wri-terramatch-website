import { useT } from "@transifex/react";
import { useCallback, useEffect, useState } from "react";

import {
  type BulkSitePolygonAttributeChanges,
  deleteSitePolygonsForSelection,
  pruneSitePolygonsCache,
  updateSitePolygonAttributesForSelection,
  updateSitePolygonStatusForSelection
} from "@/connections/SitePolygons";
import { validatePolygonSelection } from "@/connections/Validation";
import { POLYGON_APPROVED, POLYGON_INFORMATION_REQUIRED } from "@/constants/polygonStatuses";
import { useMapAreaContext } from "@/context/mapArea.provider";
import { setPolygonTableHoveredUuid } from "@/context/polygonTableInteraction.store";
import type { SitePolygonSelectionAttributes } from "@/generated/v3/researchService/researchServiceSchemas";
import ApiSlice from "@/store/apiSlice";
import { getPolygonAnalyticsContext, trackPolygonEvent } from "@/utils/ga4";
import {
  type BulkActionType,
  type PolygonsAnalyticsEntity,
  formatPolygonTargetId,
  trackBulkActionCompleted,
  trackPolygonDeleted,
  trackPolygonRunValidationClicked
} from "@/utils/polygonAnalytics";

import {
  type RunPolygonBackgroundJobParams,
  usePolygonBackgroundJob
} from "../../site/[uuid]/hooks/usePolygonBackgroundJob";
import { toApprovableFilter } from "../utils/polygonSelection";
import type { ApprovableTotals } from "./useApprovableSelectionTotals";

type SelectAllDialog = "approve" | "delete" | "edit" | "requestInformation";

type RunOnSelectionParams<Result> = Omit<RunPolygonBackgroundJobParams<Result>, "run"> & {
  run: (selection: SitePolygonSelectionAttributes) => Promise<Result>;
  onCompleted: () => void;
};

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
  const { closeMapPopups, invalidatePolygonMapTiles } = useMapAreaContext();
  const runPolygonBackgroundJob = usePolygonBackgroundJob();
  const [openDialog, setOpenDialog] = useState<SelectAllDialog | null>(null);

  useEffect(() => {
    if (polygonSelection == null) setOpenDialog(null);
  }, [polygonSelection]);

  const openApprove = useCallback(() => setOpenDialog("approve"), []);
  const openDelete = useCallback(() => setOpenDialog("delete"), []);
  const openEdit = useCallback(() => setOpenDialog("edit"), []);
  const openRequestInformation = useCallback(() => setOpenDialog("requestInformation"), []);
  const closeDialog = useCallback(() => setOpenDialog(null), []);

  const runOnSelection = useCallback(
    <Result>({ run, onCompleted, ...job }: RunOnSelectionParams<Result>) => {
      if (polygonSelection == null) return;

      clearBulkTableSelection();
      void runPolygonBackgroundJob({
        ...job,
        run: async () => {
          const result = await run(polygonSelection);
          closeMapPopups();
          setPolygonTableHoveredUuid(null);
          invalidatePolygonMapTiles();
          onCompleted();
          return result;
        }
      });
    },
    [clearBulkTableSelection, closeMapPopups, invalidatePolygonMapTiles, polygonSelection, runPolygonBackgroundJob]
  );

  const trackCompleted = useCallback(
    (actionType: BulkActionType, polygonCount: number) =>
      trackBulkActionCompleted({ ...analyticsEntity, actionType, polygonCount }),
    [analyticsEntity]
  );

  const runValidation = useCallback(() => {
    trackPolygonRunValidationClicked({ ...analyticsEntity, polygonIds: [] });
    runOnSelection({
      job: "validating",
      polygonCount: selectedCount,
      run: async selection => {
        const summary = await validatePolygonSelection(selection);
        pruneSitePolygonsCache();
        return summary;
      },
      completeLabel: t("Validation Complete"),
      completeCaption: summary =>
        summary == null
          ? undefined
          : t("{passed} passed, {partial} partially passed, {failed} failed", {
              passed: summary.passedPolygons.toLocaleString(),
              partial: summary.partialPolygons.toLocaleString(),
              failed: summary.failedPolygons.toLocaleString()
            }),
      errorLabel: t("Failed to Validate Polygons"),
      onCompleted: () => trackCompleted("run_validation", selectedCount)
    });
  }, [analyticsEntity, runOnSelection, selectedCount, t, trackCompleted]);

  const approveSelection = useCallback(
    (comment: string) => {
      const approvableSelection = polygonSelection == null ? null : toApprovableFilter(polygonSelection);
      if (approvableSelection == null || approvableTotals == null || approvableTotals.count === 0) return;

      runOnSelection({
        job: "approving",
        polygonCount: approvableTotals.count,
        completeLabel: t("Polygons approved"),
        errorLabel: t("Error Approving Polygons"),
        run: async () => {
          await updateSitePolygonStatusForSelection(approvableSelection, POLYGON_APPROVED, comment);
          ApiSlice.pruneCache("auditStatuses");
        },
        onCompleted: () => trackCompleted("approve", approvableTotals.count)
      });
    },
    [approvableTotals, polygonSelection, runOnSelection, t, trackCompleted]
  );

  const requestInformationForSelection = useCallback(
    (comment: string) =>
      runOnSelection({
        job: "requestingInformation",
        polygonCount: selectedCount,
        completeLabel: t("Information requested"),
        errorLabel: t("Error Requesting Information for Polygons"),
        run: async selection => {
          await updateSitePolygonStatusForSelection(selection, POLYGON_INFORMATION_REQUIRED, comment);
          ApiSlice.pruneCache("auditStatuses");
        },
        onCompleted: () => trackCompleted("request_information", selectedCount)
      }),
    [runOnSelection, selectedCount, t, trackCompleted]
  );

  const deleteSelection = useCallback(
    () =>
      runOnSelection({
        job: "deleting",
        polygonCount: selectedCount,
        completeLabel: t("Deletion Complete"),
        errorLabel: t("Error Deleting Polygons"),
        run: deleteSitePolygonsForSelection,
        onCompleted: () => {
          trackPolygonDeleted({
            siteUuid: analyticsEntity.entityType === "sites" ? analyticsEntity.entityUuid : undefined,
            polygonIds: [],
            polygonCount: selectedCount
          });
          trackCompleted("delete", selectedCount);
        }
      }),
    [analyticsEntity, runOnSelection, selectedCount, t, trackCompleted]
  );

  const saveAttributes = useCallback(
    (attributeChanges: BulkSitePolygonAttributeChanges) =>
      runOnSelection({
        job: "savingChanges",
        polygonCount: selectedCount,
        completeLabel: t("Changes Saved"),
        errorLabel: t("Error Updating Polygon Details"),
        run: async selection => {
          await updateSitePolygonAttributesForSelection(selection, attributeChanges);
          ApiSlice.pruneCache("validations");
        },
        onCompleted: () =>
          trackPolygonEvent("polygon_attributes_edited", {
            ...getPolygonAnalyticsContext({
              entityType: analyticsEntity.entityType,
              entityId: analyticsEntity.entityUuid
            }),
            polygon_id: formatPolygonTargetId([]),
            polygon_count: selectedCount,
            entry_point: "bulk_actions"
          })
      }),
    [analyticsEntity, runOnSelection, selectedCount, t]
  );

  return {
    isApproveOpen: openDialog === "approve",
    isDeleteOpen: openDialog === "delete",
    isEditOpen: openDialog === "edit",
    isRequestInformationOpen: openDialog === "requestInformation",
    openApprove,
    openDelete,
    openEdit,
    openRequestInformation,
    closeDialog,
    runValidation,
    approveSelection,
    requestInformationForSelection,
    deleteSelection,
    saveAttributes
  };
};

export type SelectAllPolygonActions = ReturnType<typeof useSelectAllPolygonActions>;
