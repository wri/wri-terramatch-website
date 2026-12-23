import { useT } from "@transifex/react";
import { useCallback, useEffect, useState } from "react";

import {
  type BulkSitePolygonAttributeChanges,
  deleteSitePolygonsForSelection,
  updateSitePolygonAttributesForSelection
} from "@/connections/SitePolygons";
import { useMapAreaContext } from "@/context/mapArea.provider";
import type { SitePolygonSelectionAttributes } from "@/generated/v3/researchService/researchServiceSchemas";
import ApiSlice from "@/store/apiSlice";
import { getPolygonAnalyticsContext, trackPolygonEvent } from "@/utils/ga4";
import {
  type PolygonsAnalyticsEntity,
  formatPolygonTargetId,
  trackBulkActionCompleted,
  trackPolygonDeleted
} from "@/utils/polygonAnalytics";

import { usePolygonBackgroundJob } from "../../site/[uuid]/hooks/usePolygonBackgroundJob";

type UseSelectAllDeleteEditActionsParams = {
  polygonSelection: SitePolygonSelectionAttributes | undefined;
  selectedCount: number;
  analyticsEntity: PolygonsAnalyticsEntity;
  clearBulkTableSelection: () => void;
};

export const useSelectAllDeleteEditActions = ({
  polygonSelection,
  selectedCount,
  analyticsEntity,
  clearBulkTableSelection
}: UseSelectAllDeleteEditActionsParams) => {
  const t = useT();
  const { invalidatePolygonMapTiles } = useMapAreaContext();
  const runPolygonBackgroundJob = usePolygonBackgroundJob();
  const [openAction, setOpenAction] = useState<"delete" | "edit" | null>(null);

  useEffect(() => {
    if (polygonSelection == null) setOpenAction(null);
  }, [polygonSelection]);

  const openDelete = useCallback(() => setOpenAction("delete"), []);
  const openEdit = useCallback(() => setOpenAction("edit"), []);
  const close = useCallback(() => setOpenAction(null), []);

  const deleteSelection = useCallback(() => {
    if (polygonSelection == null) return;

    clearBulkTableSelection();
    void runPolygonBackgroundJob({
      job: "deleting",
      polygonCount: selectedCount,
      completeLabel: t("Deletion Complete"),
      errorLabel: t("Error Deleting Polygons"),
      run: async () => {
        await deleteSitePolygonsForSelection(polygonSelection);
        invalidatePolygonMapTiles();
        trackPolygonDeleted({
          siteUuid: analyticsEntity.entityType === "sites" ? analyticsEntity.entityUuid : undefined,
          polygonIds: [],
          polygonCount: selectedCount
        });
        trackBulkActionCompleted({ ...analyticsEntity, actionType: "delete", polygonCount: selectedCount });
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

  const saveAttributes = useCallback(
    (attributeChanges: BulkSitePolygonAttributeChanges) => {
      if (polygonSelection == null) return;

      clearBulkTableSelection();
      void runPolygonBackgroundJob({
        job: "savingChanges",
        polygonCount: selectedCount,
        completeLabel: t("Changes Saved"),
        errorLabel: t("Error Updating Polygon Details"),
        run: async () => {
          await updateSitePolygonAttributesForSelection(polygonSelection, attributeChanges);
          ApiSlice.pruneCache("validations");
          invalidatePolygonMapTiles();
          trackPolygonEvent("polygon_attributes_edited", {
            ...getPolygonAnalyticsContext({
              entityType: analyticsEntity.entityType,
              entityId: analyticsEntity.entityUuid
            }),
            polygon_id: formatPolygonTargetId([]),
            polygon_count: selectedCount,
            entry_point: "bulk_actions"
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
    isDeleteOpen: openAction === "delete",
    isEditOpen: openAction === "edit",
    openDelete,
    openEdit,
    close,
    deleteSelection,
    saveAttributes
  };
};

export type SelectAllDeleteEditActions = ReturnType<typeof useSelectAllDeleteEditActions>;
