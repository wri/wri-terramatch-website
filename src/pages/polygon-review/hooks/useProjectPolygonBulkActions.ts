import { useT } from "@transifex/react";
import { noop } from "lodash";
import { useCallback, useMemo } from "react";

import { pruneSitePolygonsCache } from "@/connections/SitePolygons";
import { useMapAreaContext } from "@/context/mapArea.provider";
import { usePolygonTableLockLabel } from "@/context/polygonActionLock.store";
import { usePolygonEditDrawer } from "@/context/polygonEditDrawer.provider";
import { openPolygonEditDrawerForPolygonId } from "@/context/polygonEditDrawer.utils";
import { setPolygonTableHoveredUuid } from "@/context/polygonTableInteraction.store";
import type {
  SitePolygonLightDto,
  SitePolygonSelectionAttributes,
  ValidationDto
} from "@/generated/v3/researchService/researchServiceSchemas";
import Log from "@/utils/log";

import { buildPolygonValidationsMap } from "../../site/[uuid]/components/Modals/validationCriteria";
import type { PolygonTableRow } from "../../site/[uuid]/components/PolygonTableRow";
import type { OverlapFixSelectionSummary } from "../../site/[uuid]/hooks/overlapFix.utils";
import { useMapPopupReviewActions } from "../../site/[uuid]/hooks/useMapPopupReviewActions";
import { usePolygonValidationJob } from "../../site/[uuid]/hooks/usePolygonValidationJob";
import { useSelectedSitePolygons } from "../../site/[uuid]/hooks/useSelectedSitePolygons";
import {
  type PolygonDownloadFormat,
  useSitePolygonBulkActions
} from "../../site/[uuid]/hooks/useSitePolygonBulkActions";
import { useSitePolygonReviewActions } from "../../site/[uuid]/hooks/useSitePolygonReviewActions";
import {
  useSitePolygonValidationPoll,
  useSitePolygonValidationState
} from "../../site/[uuid]/hooks/useSitePolygonValidationPolling";
import { showPolygonErrorToast } from "../../site/[uuid]/utils/polygonOperationToasts";
import type { ApprovableTotals } from "./useApprovableSelectionTotals";
import { usePolygonExport } from "./usePolygonExport";
import { useSelectAllDeleteEditActions } from "./useSelectAllDeleteEditActions";
import { useSelectAllPolygonActions } from "./useSelectAllPolygonActions";

const NO_OVERLAP_FIX_SUMMARY: OverlapFixSelectionSummary = {
  overlapCandidates: [],
  fixableCandidates: [],
  notFixableCandidates: []
};
const skipValidationsFetch = async (): Promise<ValidationDto[] | undefined> => undefined;

const refetchPolygons = async () => {
  pruneSitePolygonsCache();
};

type UseProjectPolygonBulkActionsParams = {
  projectUuid: string | null;
  polygons: SitePolygonLightDto[];
  selectedRows: PolygonTableRow[];
  selectedRowIds: Set<string | number>;
  setSelectedRowIds: (ids: Set<string | number>) => void;
  polygonSelection: SitePolygonSelectionAttributes | undefined;
  approvableTotals: ApprovableTotals | undefined;
  selectedCount: number;
};

export const useProjectPolygonBulkActions = ({
  projectUuid,
  polygons,
  selectedRows,
  selectedRowIds,
  setSelectedRowIds,
  polygonSelection,
  approvableTotals,
  selectedCount
}: UseProjectPolygonBulkActionsParams) => {
  const t = useT();
  const entityUuid = projectUuid ?? "";
  const { isOpen: isEditPolygonOpen } = usePolygonEditDrawer();
  const {
    closeMapPopups,
    editPolygon,
    polygonApproveConfirmation,
    setPolygonApproveConfirmation,
    polygonRequestInformationConfirmation,
    setPolygonRequestInformationConfirmation
  } = useMapAreaContext();

  const clearBulkTableSelection = useCallback(() => {
    setSelectedRowIds(new Set());
    closeMapPopups();
    setPolygonTableHoveredUuid(null);
  }, [closeMapPopups, setSelectedRowIds]);

  const findTableSitePolygon = useCallback(
    (polygonId: string) => polygons.find(polygon => polygon.polygonUuid === polygonId || polygon.uuid === polygonId),
    [polygons]
  );

  const validationState = useSitePolygonValidationState();

  const polygonValidations = useMemo(
    () => buildPolygonValidationsMap(validationState.supplementalValidations),
    [validationState.supplementalValidations]
  );

  const selection = useSelectedSitePolygons({
    polygonsData: polygons,
    selectedRowIds,
    selectedRows,
    isEditPolygonOpen,
    editPolygonUuid: editPolygon.uuid !== "" ? editPolygon.uuid : null
  });

  const bulkActions = useSitePolygonBulkActions({
    entityName: "projects",
    entityUuid,
    polygonsData: polygons,
    selectedRows,
    selectedSitePolygons: selection.selectedSitePolygons,
    selectedSitePolygonUuids: selection.selectedSitePolygonUuids,
    selectedGeometryPolygonUuids: selection.selectedGeometryPolygonUuids,
    selectedSubmittablePolygons: selection.selectedSubmittablePolygons,
    selectedSubmittablePolygonUuids: selection.selectedSubmittablePolygonUuids,
    selectedOverlapFixSummary: NO_OVERLAP_FIX_SUMMARY,
    hasSelectedOverlapFailure: false,
    clearBulkTableSelection,
    refetchPolygons,
    fetchAllValidationPages: skipValidationsFetch,
    fetchOverlapValidations: skipValidationsFetch,
    onOverlapFixResultsOpen: noop,
    onValidationJobsStarted: validationState.handleValidationJobsStarted,
    onValidationPendingClear: validationState.clearValidationPending,
    onValidationUiCleared: validationState.handleValidationUiCleared
  });

  useSitePolygonValidationPoll({
    entityName: "projects",
    entityUuid,
    polygonsData: polygons,
    pendingValidationPolygonUuids: validationState.pendingValidationPolygonUuids,
    setPendingValidationPolygonUuids: validationState.setPendingValidationPolygonUuids,
    setSupplementalValidations: validationState.setSupplementalValidations,
    setValidationZoomPolygonUuids: validationState.setValidationZoomPolygonUuids,
    priorValidationStatusRef: validationState.priorValidationStatusRef,
    validationShapeEditedRef: validationState.validationShapeEditedRef,
    pendingValidationTrackBulkRef: validationState.pendingValidationTrackBulkRef,
    validationRunStartedAtRef: validationState.validationRunStartedAtRef,
    validationAfterCriteriaClearRef: validationState.validationAfterCriteriaClearRef,
    pendingValidationKeyRef: validationState.pendingValidationKeyRef,
    validationPollingGenerationRef: validationState.validationPollingGenerationRef,
    clearValidationPending: validationState.clearValidationPending,
    refetchPolygons,
    fetchPageValidations: skipValidationsFetch,
    fetchOverlapValidations: skipValidationsFetch,
    isEditPolygonOpen,
    showValidationResultsModalIfPending: bulkActions.showValidationResultsModalIfPending,
    cancelPendingValidationResultsModal: bulkActions.cancelPendingValidationResultsModal,
    t
  });

  const reviewActions = useSitePolygonReviewActions({
    entityName: "projects",
    entityUuid,
    editPolygonUuid: editPolygon.uuid,
    selectedRows,
    findTableSitePolygon,
    approvePolygons: bulkActions.approvePolygons,
    requestInformationForPolygons: bulkActions.requestInformationForPolygons,
    clearBulkTableSelection,
    polygonApproveConfirmation,
    setPolygonApproveConfirmation,
    polygonRequestInformationConfirmation,
    setPolygonRequestInformationConfirmation,
    t
  });

  const openEditDrawer = useCallback(
    (polygonId: string) =>
      openPolygonEditDrawerForPolygonId({
        polygonId,
        entityName: "projects",
        entityUuid,
        findCachedSitePolygon: findTableSitePolygon
      }),
    [entityUuid, findTableSitePolygon]
  );

  const openPolygonEditDrawerByPolygonId = useCallback(
    (polygonId: string) => {
      openEditDrawer(polygonId)
        .then(opened => {
          if (!opened) showPolygonErrorToast(t("Could not find this polygon"));
        })
        .catch(error => {
          Log.error("Failed to open polygon edit drawer", error);
          showPolygonErrorToast(t("Could not open this polygon"));
        });
    },
    [openEditDrawer, t]
  );

  useMapPopupReviewActions({
    isAdminReview: true,
    runPolygonValidation: bulkActions.runValidationWithResultsModal,
    openPolygonEditDrawerByPolygonId: openEditDrawer
  });

  const { startExport, isExporting } = usePolygonExport(projectUuid ?? undefined);
  const { handleBulkDownloadClick: downloadSelectedRows } = bulkActions;
  const handleBulkDownloadClick = useCallback(
    (format: PolygonDownloadFormat) => {
      if (polygonSelection == null) {
        downloadSelectedRows(format);
        return;
      }
      clearBulkTableSelection();
      void startExport(format, polygonSelection, selectedCount);
    },
    [clearBulkTableSelection, downloadSelectedRows, polygonSelection, selectedCount, startExport]
  );

  const { runValidation, pendingStatusChange, openStatusConfirmation, closeStatusConfirmation, confirmStatusChange } =
    useSelectAllPolygonActions(clearBulkTableSelection, approvableTotals);
  const { handleBulkRunValidation: runValidationOnRows } = bulkActions;
  const handleBulkRunValidation = useCallback(() => {
    if (polygonSelection == null) {
      runValidationOnRows();
      return;
    }
    runValidation(polygonSelection, selectedCount);
  }, [polygonSelection, runValidation, runValidationOnRows, selectedCount]);
  const {
    handleOpenApprovePolygonModal: openApproveForRows,
    handleOpenRequestInformationModal: openRequestInformationForRows
  } = reviewActions;
  const handleOpenApprovePolygonModal = useCallback(() => {
    if (polygonSelection == null) {
      openApproveForRows();
      return;
    }
    openStatusConfirmation("approve", polygonSelection, selectedCount);
  }, [openApproveForRows, openStatusConfirmation, polygonSelection, selectedCount]);
  const handleOpenRequestInformationModal = useCallback(() => {
    if (polygonSelection == null) {
      openRequestInformationForRows();
      return;
    }
    openStatusConfirmation("requestInformation", polygonSelection, selectedCount);
  }, [openRequestInformationForRows, openStatusConfirmation, polygonSelection, selectedCount]);

  const selectAllDeleteEdit = useSelectAllDeleteEditActions({
    polygonSelection,
    selectedCount,
    clearBulkTableSelection
  });
  const { openDelete, openEdit } = selectAllDeleteEdit;
  const { handleOpenDeletePolygonModal: openDeleteForRows, handleBulkEditDetails: openEditForRows } = bulkActions;
  const handleOpenDeletePolygonModal = polygonSelection == null ? openDeleteForRows : openDelete;
  const handleBulkEditDetails = polygonSelection == null ? openEditForRows : openEdit;

  const { pendingValidationPolygonUuids } = validationState;
  const { isValidatingPolygons } = bulkActions;
  const isValidationInProgress = isValidatingPolygons || pendingValidationPolygonUuids.length > 0;
  usePolygonValidationJob(
    isValidationInProgress,
    isValidatingPolygons ? bulkActions.validatingPolygonCount : pendingValidationPolygonUuids.length
  );
  const tableLockLabel = usePolygonTableLockLabel();

  return {
    refetchPolygons,
    selectedTreesPlanted: selection.selectedTreesPlanted,
    selectedRestorationAreaRounded: selection.selectedRestorationAreaRounded,
    bulkActions,
    reviewActions,
    handleBulkDownloadClick,
    handleBulkRunValidation,
    handleOpenDeletePolygonModal,
    handleBulkEditDetails,
    selectAllDeleteEdit,
    handleOpenApprovePolygonModal,
    handleOpenRequestInformationModal,
    pendingStatusChange,
    approvableTotals,
    closeStatusConfirmation,
    confirmStatusChange,
    isDownloading: bulkActions.isDownloadingSelectedPolygons || isExporting,
    polygonValidations,
    pendingValidationPolygonUuids,
    validationZoomPolygonUuids: validationState.validationZoomPolygonUuids,
    handleValidationZoomConsumed: validationState.handleValidationZoomConsumed,
    openPolygonEditDrawerByPolygonId,
    clearBulkTableSelection,
    isTableLocked: tableLockLabel != null,
    tableLockLabel
  };
};

export type ProjectPolygonBulkActions = ReturnType<typeof useProjectPolygonBulkActions>;
