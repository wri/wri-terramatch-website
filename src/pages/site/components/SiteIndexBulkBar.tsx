import { FC, useCallback, useEffect, useRef, useState } from "react";

import { useEntityIndexAnalytics } from "@/components/extensive/EntityIndex/EntityIndexAnalytics.provider";
import { EntityIndexModalItem, EntityIndexModals } from "@/components/generic/EntityIndexModals/EntityIndexModals";
import EntitySubmissionProbe from "@/components/generic/EntityIndexModals/EntitySubmissionProbe";
import { useEntityIndexModalsCopy } from "@/components/generic/EntityIndexModals/useEntityIndexModalsCopy";
import { useGetEditEntityHandler } from "@/hooks/entity/useGetEditEntityHandler";
import type { EntityIndexBulkActionType } from "@/utils/analytics/entityIndexAnalytics";

import type { SiteIndexSite } from "./siteIndex.types";
import SiteIndexBulkActionToolbar from "./SiteIndexBulkActionToolbar";
import { useSiteIndexSelectionActions, useSiteIndexSelectionState } from "./SiteIndexSelection.provider";
import { isSiteDeletable, isSiteSubmittable } from "./siteIndexSubmit";
import { useSiteIndexBulkActions } from "./useSiteIndexBulkActions";

const isAnySite = () => true;

type SiteIndexBulkBarProps = {
  onSitesChanged: () => void;
};

const SiteIndexBulkBar: FC<SiteIndexBulkBarProps> = ({ onSitesChanged }) => {
  const { selectedSites } = useSiteIndexSelectionState();
  const { clearSelection } = useSiteIndexSelectionActions();
  const [openDeleteModal, setOpenDeleteModal] = useState(false);
  const [openSubmitModal, setOpenSubmitModal] = useState(false);
  const [openSubmittedModal, setOpenSubmittedModal] = useState(false);
  const [submittedItems, setSubmittedItems] = useState<EntityIndexModalItem[]>([]);
  const [completeness, setCompleteness] = useState<Record<string, boolean>>({});
  const modalsCopy = useEntityIndexModalsCopy("site");
  const analytics = useEntityIndexAnalytics();

  const trackedSelectionCountRef = useRef(selectedSites.length);
  useEffect(() => {
    if (trackedSelectionCountRef.current === selectedSites.length) return;

    trackedSelectionCountRef.current = selectedSites.length;
    // Submit and delete only apply to draft and information required sites; delete is the narrower of the two.
    analytics?.trackSelectionChanged({
      selectionCount: selectedSites.length,
      eligibleCount: selectedSites.filter(isSiteSubmittable).length
    });
  }, [analytics, selectedSites]);

  const trackBulkAction = useCallback(
    (actionType: EntityIndexBulkActionType, isEligible: (site: SiteIndexSite) => boolean) =>
      analytics?.trackBulkActionSubmitted({
        actionType,
        selectedCount: selectedSites.length,
        eligibleCount: selectedSites.filter(isEligible).length
      }),
    [analytics, selectedSites]
  );

  const handleCompleteness = useCallback((siteUuid: string, complete: boolean) => {
    setCompleteness(previous => (previous[siteUuid] === complete ? previous : { ...previous, [siteUuid]: complete }));
  }, []);
  const isSubmissionReady = useCallback((site: SiteIndexSite) => completeness[site.id] === true, [completeness]);

  const { isDownloading, isUpdating, canEdit, canDelete, canSubmit, handleDownload, handleDelete, handleSubmit } =
    useSiteIndexBulkActions({
      selectedSites,
      isSubmissionReady,
      onSitesChanged
    });

  const editSite = canEdit ? selectedSites[0] : undefined;
  const { handleEdit, EditModals } = useGetEditEntityHandler({
    entityName: "sites",
    entityUUID: editSite?.id ?? "",
    entityStatus: editSite?.status ?? "draft",
    updateRequestStatus: editSite?.updateRequestStatus ?? null,
    feedback: editSite?.feedback ?? null,
    useInformationRequiredModal: true
  });

  const handleConfirmDelete = useCallback(async () => {
    trackBulkAction("delete", isSiteDeletable);
    await handleDelete();
    clearSelection();
  }, [clearSelection, handleDelete, trackBulkAction]);

  const handleConfirmSubmit = useCallback(async () => {
    trackBulkAction("submit", isSiteSubmittable);
    await handleSubmit();
    setSubmittedItems(selectedSites);
    setOpenSubmittedModal(true);
    clearSelection();
  }, [clearSelection, handleSubmit, selectedSites, trackBulkAction]);

  return (
    <>
      {EditModals}
      {selectedSites.filter(isSiteSubmittable).map(site => (
        <EntitySubmissionProbe key={site.id} entityName="sites" entityUuid={site.id} onResult={handleCompleteness} />
      ))}
      <SiteIndexBulkActionToolbar
        selectedSites={selectedSites}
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
          trackBulkAction("download", isAnySite);
          void handleDownload();
        }}
        onEdit={handleEdit}
        onSubmit={() => {
          if (!canSubmit) {
            return;
          }
          setOpenSubmitModal(true);
        }}
      />
      <EntityIndexModals
        copy={modalsCopy}
        items={selectedSites}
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

export default SiteIndexBulkBar;
