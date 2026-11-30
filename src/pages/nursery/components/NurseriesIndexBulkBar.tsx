import { FC, useCallback, useEffect, useRef, useState } from "react";

import { useEntityIndexAnalytics } from "@/components/extensive/EntityIndex/EntityIndexAnalytics.provider";
import { EntityIndexModalItem, EntityIndexModals } from "@/components/generic/EntityIndexModals/EntityIndexModals";
import EntitySubmissionProbe from "@/components/generic/EntityIndexModals/EntitySubmissionProbe";
import { useEntityIndexModalsCopy } from "@/components/generic/EntityIndexModals/useEntityIndexModalsCopy";
import { useGetEditEntityHandler } from "@/hooks/entity/useGetEditEntityHandler";
import type { EntityIndexBulkActionType } from "@/utils/analytics/entityIndexAnalytics";

import { useNurseriesSelectionActions, useNurseriesSelectionState } from "../NurseriesSelection.provider";
import type { NurseryIndexRow } from "../nurseryIndex.types";
import { isNurseryDeletable, isNurserySubmittable } from "../nurseryIndexSubmit";
import { useNurseriesBulkActions } from "../useNurseriesBulkActions";
import NurseriesIndexBulkActionToolbar from "./NurseriesIndexBulkActionToolbar";

const isAnyNursery = () => true;

type NurseriesIndexBulkBarProps = {
  onNurseriesChanged: () => void;
};

const NurseriesIndexBulkBar: FC<NurseriesIndexBulkBarProps> = ({ onNurseriesChanged }) => {
  const { selectedNurseries } = useNurseriesSelectionState();
  const { clearSelection } = useNurseriesSelectionActions();
  const [openDeleteModal, setOpenDeleteModal] = useState(false);
  const [openSubmitModal, setOpenSubmitModal] = useState(false);
  const [openSubmittedModal, setOpenSubmittedModal] = useState(false);
  const [submittedItems, setSubmittedItems] = useState<EntityIndexModalItem[]>([]);
  const [completeness, setCompleteness] = useState<Record<string, boolean>>({});
  const modalsCopy = useEntityIndexModalsCopy("nursery");
  const analytics = useEntityIndexAnalytics();

  const trackedSelectionCountRef = useRef(selectedNurseries.length);
  useEffect(() => {
    if (trackedSelectionCountRef.current === selectedNurseries.length) return;

    trackedSelectionCountRef.current = selectedNurseries.length;
    // Submit and delete only apply to draft and information required nurseries; delete is the narrower of the two.
    analytics?.trackSelectionChanged({
      selectionCount: selectedNurseries.length,
      eligibleCount: selectedNurseries.filter(isNurserySubmittable).length
    });
  }, [analytics, selectedNurseries]);

  const trackBulkAction = useCallback(
    (actionType: EntityIndexBulkActionType, isEligible: (nursery: NurseryIndexRow) => boolean) =>
      analytics?.trackBulkActionSubmitted({
        actionType,
        selectedCount: selectedNurseries.length,
        eligibleCount: selectedNurseries.filter(isEligible).length
      }),
    [analytics, selectedNurseries]
  );

  const handleCompleteness = useCallback((nurseryUuid: string, complete: boolean) => {
    setCompleteness(previous =>
      previous[nurseryUuid] === complete ? previous : { ...previous, [nurseryUuid]: complete }
    );
  }, []);
  const isSubmissionReady = useCallback(
    (nursery: NurseryIndexRow) => completeness[nursery.uuid] === true,
    [completeness]
  );

  const { isDownloading, isUpdating, canEdit, canDelete, canSubmit, handleDownload, handleDelete, handleSubmit } =
    useNurseriesBulkActions({
      selectedNurseries,
      isSubmissionReady,
      onNurseriesChanged
    });

  // Edit is only available for a single selection; route it through the shared handler so approved nurseries
  // get the same "resubmit for approval" confirmation as the nursery page.
  const editNursery = canEdit ? selectedNurseries[0] : undefined;
  const { handleEdit, EditModals } = useGetEditEntityHandler({
    entityName: "nurseries",
    entityUUID: editNursery?.uuid ?? "",
    entityStatus: editNursery?.status ?? "draft",
    updateRequestStatus: editNursery?.updateRequestStatus ?? null,
    useInformationRequiredModal: true
  });

  const handleEditClick = useCallback(() => {
    if (editNursery == null) {
      return;
    }
    handleEdit();
  }, [editNursery, handleEdit]);

  const handleConfirmDelete = useCallback(async () => {
    trackBulkAction("delete", isNurseryDeletable);
    await handleDelete();
    clearSelection();
  }, [clearSelection, handleDelete, trackBulkAction]);

  const handleConfirmSubmit = useCallback(async () => {
    trackBulkAction("submit", isNurserySubmittable);
    await handleSubmit();
    setSubmittedItems(selectedNurseries);
    setOpenSubmittedModal(true);
    clearSelection();
  }, [clearSelection, handleSubmit, selectedNurseries, trackBulkAction]);

  return (
    <>
      {EditModals}
      {selectedNurseries.filter(isNurserySubmittable).map(nursery => (
        <EntitySubmissionProbe
          key={nursery.uuid}
          entityName="nurseries"
          entityUuid={nursery.uuid}
          onResult={handleCompleteness}
        />
      ))}
      <NurseriesIndexBulkActionToolbar
        selectedNurseries={selectedNurseries}
        isDownloading={isDownloading}
        isUpdating={isUpdating}
        canEdit={canEdit}
        canDelete={canDelete}
        canSubmit={canSubmit}
        onCancel={clearSelection}
        onDelete={() => {
          if (!canDelete) {
            return;
          }
          setOpenDeleteModal(true);
        }}
        onDownload={() => {
          trackBulkAction("download", isAnyNursery);
          void handleDownload();
        }}
        onEdit={handleEditClick}
        onSubmit={() => {
          if (!canSubmit) {
            return;
          }
          setOpenSubmitModal(true);
        }}
      />
      <EntityIndexModals
        copy={modalsCopy}
        items={selectedNurseries}
        submittedItems={submittedItems}
        openDeleteModal={openDeleteModal}
        openSubmitModal={openSubmitModal}
        openSubmittedModal={openSubmittedModal}
        onDeleteModalOpenChange={setOpenDeleteModal}
        onSubmitModalOpenChange={setOpenSubmitModal}
        onSubmittedModalOpenChange={setOpenSubmittedModal}
        onDelete={handleConfirmDelete}
        onSubmit={handleConfirmSubmit}
      />
    </>
  );
};

export default NurseriesIndexBulkBar;
