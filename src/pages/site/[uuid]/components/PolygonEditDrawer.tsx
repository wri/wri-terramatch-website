import { Flex, Text } from "@chakra-ui/react";
import { useT } from "@transifex/react";
import { FC, useCallback, useEffect, useMemo, useRef, useState } from "react";

import { getUnreadCommentCount, useAuditStatuses } from "@/connections/AuditStatus";
import { useMyUser } from "@/connections/User";
import { useMapAreaContext } from "@/context/mapArea.provider";
import { usePolygonActionLocked } from "@/context/polygonActionLock.store";
import type { PolygonEditDrawerPolygon, PolygonEditDrawerTab } from "@/context/polygonEditDrawer.types";
import { SitePolygonLightDto } from "@/generated/v3/researchService/researchServiceSchemas";
import ButtonGroup from "@/redesignComponents/actions/Buttons/ButtonGroup/ButtonGroup";
import Drawer from "@/redesignComponents/containers/Drawer/Drawer";
import FilterPanel from "@/redesignComponents/containers/FilterPanel/FilterPanel";
import TabBar from "@/redesignComponents/navigation/TabBar/TabBar";
import NumberBadge from "@/redesignComponents/status/Badge/NumberBadge";
import ApiSlice from "@/store/apiSlice";

import DeleteAnrMonitoringPlots from "./Modals/AnrMonitoringPlots/DeleteAnrMonitoringPlots";
import UploadAnrMonitoringPlots from "./Modals/AnrMonitoringPlots/UploadAnrMonitoringPlots";
import { useAnrMonitoringPlotActions } from "./Modals/AnrMonitoringPlots/useAnrMonitoringPlotActions";
import DeletePolygon from "./Modals/DeletePolygon";
import SavePolygon from "./Modals/SavePolygon";
import SubmitPolygonConfirmation from "./Modals/SubmitPolygonConfirmation";
import PolygonCommentContent from "./PolygonCommentContent";
import type {
  PolygonOverlapFixCallback,
  PolygonRunValidationCallback,
  PolygonRunValidationWithResultsCallback,
  PolygonSaveCallback,
  PolygonValidationClearedCallback
} from "./polygonEdit.types";
import PolygonEditContent from "./PolygonEditContent";
import type { SavePolygonFlowOptions } from "./polygonEditSave";
import { hasRequiredPolygonAttributes, requiredPolygonAttributesFromSitePolygon } from "./polygonEditValidation";
import PolygonSystemValidationContent from "./PolygonSystemValidationContent";
import type { PolygonTableRow } from "./PolygonTableRow";
import { mapSitePolygonToTableRow } from "./polygonTableRow.utils";

interface PolygonEditDrawerProps {
  open?: boolean;
  polygon?: PolygonEditDrawerPolygon | null;
  selectedPolygon?: SitePolygonLightDto;
  onOpenChange?: (open: boolean) => void;
  onSaved?: PolygonSaveCallback;
  onOverlapFixed?: PolygonOverlapFixCallback;
  onRunValidation?: PolygonRunValidationCallback;
  onRunValidationWithResultsModal?: PolygonRunValidationWithResultsCallback;
  onValidationCleared?: PolygonValidationClearedCallback;
  onPolygonUpdated?: (polygon: SitePolygonLightDto) => void;
  onSuppressMapSelectionHighlightChange?: (value: boolean) => void;
  onRequestApproveModal?: () => void;
  onRequestInformationModal?: () => void;
  defaultTab?: PolygonEditDrawerTab;
}

const PolygonEditDrawer: FC<PolygonEditDrawerProps> = ({
  open,
  polygon,
  selectedPolygon,
  onOpenChange,
  onSaved,
  onOverlapFixed,
  onRunValidation,
  onRunValidationWithResultsModal,
  onValidationCleared,
  onPolygonUpdated,
  onSuppressMapSelectionHighlightChange,
  onRequestApproveModal,
  onRequestInformationModal,
  defaultTab = "edit"
}) => {
  const t = useT();
  const [, { user }] = useMyUser();
  const { draftPolygonGeometry, siteData } = useMapAreaContext();
  const [activeTab, setActiveTab] = useState<string>(defaultTab);
  // TabBar is uncontrolled, so each request remounts it to show the Edit tab as selected.
  const [editTabRequests, setEditTabRequests] = useState(0);
  const [saveEditContent, setSaveEditContent] = useState<
    ((options?: SavePolygonFlowOptions) => Promise<SitePolygonLightDto | null>) | null
  >(null);
  const deletePolygonRef = useRef<(() => Promise<void>) | null>(null);
  const submitPolygonRef = useRef<((comment: string) => Promise<void>) | null>(null);
  const saveAndRunValidationRef = useRef<(() => Promise<boolean>) | null>(null);
  const hasUnsavedChangesRef = useRef<(() => boolean) | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const isActionLocked = usePolygonActionLocked();
  const [showSaveConfirmationModal, setShowSaveConfirmationModal] = useState(false);
  const [isSubmitWithUnsavedChangesModal, setIsSubmitWithUnsavedChangesModal] = useState(false);
  const [hasPendingOverlapFixSave, setHasPendingOverlapFixSave] = useState(false);
  const [pendingOverlapFixSaveModal, setPendingOverlapFixSaveModal] = useState(false);
  const [deletePayload, setDeletePayload] = useState<{ polygons: PolygonTableRow[] } | null>(null);
  const [submitPayload, setSubmitPayload] = useState<{ polygons: PolygonTableRow[] } | null>(null);
  const [anrPlotsModal, setAnrPlotsModal] = useState<
    null | { kind: "upload"; mode: "upload" | "replace" } | { kind: "delete" }
  >(null);
  const preserveActiveTabOnNextPolygonSyncRef = useRef<string | null>(null);
  const deleteConfirmedRef = useRef(false);
  const getPolygonNameForSaveRef = useRef<() => string>(() => polygon?.polygonName?.trim() ?? "");
  const [savePolygonName, setSavePolygonName] = useState("");
  const [hasPlantStartDate, setHasPlantStartDate] = useState(false);
  const [hasRequiredAttributes, setHasRequiredAttributes] = useState(false);
  const [hasUnsavedChangesInvalidatingValidation, setHasUnsavedChangesInvalidatingValidation] = useState(false);
  const isCreateMode = selectedPolygon?.primaryUuid == null || selectedPolygon.primaryUuid === "";
  const isPolygonNameMissing = savePolygonName.trim() === "";
  const isPlantStartDateMissing = !hasPlantStartDate;
  const isRequiredAttributesMissing = !hasRequiredAttributes;
  const isSaveDisabled =
    (activeTab === "edit" && isCreateMode && draftPolygonGeometry == null) ||
    isPolygonNameMissing ||
    isPlantStartDateMissing ||
    isRequiredAttributesMissing;
  const hasValidPolygonUuid = polygon?.polygonUuid != null;
  const resolvedSiteUuid = useMemo(
    () => selectedPolygon?.siteId ?? (siteData != null && "uuid" in siteData ? siteData.uuid : ""),
    [selectedPolygon?.siteId, siteData]
  );

  const [, { data: auditStatusesData }] = useAuditStatuses({
    entity: "sitePolygons",
    uuid: selectedPolygon?.uuid ?? "",
    types: ["comment"],
    enabled: hasValidPolygonUuid
  });

  const unreadCommentCount = useMemo(() => getUnreadCommentCount(auditStatusesData, user), [auditStatusesData, user]);
  const drawerTabIdentityKey =
    selectedPolygon?.primaryUuid ??
    selectedPolygon?.uuid ??
    polygon?.sitePolygon?.primaryUuid ??
    polygon?.sitePolygon?.uuid ??
    "";

  useEffect(() => {
    setAnrPlotsModal(null);
    const preservedIdentityKey = preserveActiveTabOnNextPolygonSyncRef.current;
    if (preservedIdentityKey != null) {
      if (preservedIdentityKey === drawerTabIdentityKey) {
        preserveActiveTabOnNextPolygonSyncRef.current = null;
        return;
      }
      preserveActiveTabOnNextPolygonSyncRef.current = null;
    }
    setEditTabRequests(0);
    if (drawerTabIdentityKey === "") {
      setActiveTab("edit");
      return;
    }
    setActiveTab(defaultTab);
  }, [defaultTab, drawerTabIdentityKey]);

  useEffect(() => {
    if (!open) {
      setHasPendingOverlapFixSave(false);
      setPendingOverlapFixSaveModal(false);
    }
  }, [open]);

  useEffect(() => {
    if (!pendingOverlapFixSaveModal || activeTab !== "edit" || saveEditContent == null || isCreateMode) {
      return;
    }

    setIsSubmitWithUnsavedChangesModal(true);
    setShowSaveConfirmationModal(true);
    setPendingOverlapFixSaveModal(false);
  }, [activeTab, isCreateMode, pendingOverlapFixSaveModal, saveEditContent]);

  const selectedPolygonIdentityKey = `${selectedPolygon?.uuid ?? ""}:${selectedPolygon?.polygonUuid ?? ""}`;

  useEffect(() => {
    setSaveEditContent(null);
    setIsSubmitWithUnsavedChangesModal(false);
    setShowSaveConfirmationModal(false);
    setHasUnsavedChangesInvalidatingValidation(false);
    const initialName = polygon?.polygonName?.trim() ?? "";
    getPolygonNameForSaveRef.current = () => polygon?.polygonName?.trim() ?? "";
    setSavePolygonName(initialName);
    setHasPlantStartDate(selectedPolygon?.plantStart != null && selectedPolygon.plantStart !== "");
    setHasRequiredAttributes(hasRequiredPolygonAttributes(requiredPolygonAttributesFromSitePolygon(selectedPolygon)));
  }, [selectedPolygonIdentityKey, polygon?.polygonName, selectedPolygon]);

  const registerSave = useCallback(
    (saveHandler: (options?: SavePolygonFlowOptions) => Promise<SitePolygonLightDto | null>) => {
      setSaveEditContent(() => saveHandler);
    },
    []
  );

  const registerDelete = useCallback((deleteHandler: () => Promise<void>) => {
    deletePolygonRef.current = deleteHandler;
  }, []);

  const registerSubmit = useCallback((submitHandler: (comment: string) => Promise<void>) => {
    submitPolygonRef.current = submitHandler;
  }, []);

  const registerSaveAndRunValidation = useCallback((saveAndRunValidationHandler: () => Promise<boolean>) => {
    saveAndRunValidationRef.current = saveAndRunValidationHandler;
  }, []);

  const registerHasUnsavedChanges = useCallback((hasUnsavedChanges: () => boolean) => {
    hasUnsavedChangesRef.current = hasUnsavedChanges;
  }, []);

  const registerPolygonName = useCallback((getPolygonName: () => string) => {
    getPolygonNameForSaveRef.current = getPolygonName;
    setSavePolygonName(getPolygonName());
  }, []);

  const registerPlantStartDate = useCallback((getHasPlantStartDate: () => boolean) => {
    setHasPlantStartDate(getHasPlantStartDate());
  }, []);

  const registerRequiredAttributes = useCallback((getHasRequiredAttributes: () => boolean) => {
    setHasRequiredAttributes(getHasRequiredAttributes());
  }, []);

  const saveConfirmationPolygonName = getPolygonNameForSaveRef.current().trim();
  const sitePolygonUuidForAnr = selectedPolygon?.uuid ?? "";
  const {
    deleteAnrPlotFile,
    isDeleting: isDeletingAnrPlots,
    isUploading: isUploadingAnrPlots,
    uploadAnrPlotFile
  } = useAnrMonitoringPlotActions({
    sitePolygonUuid: sitePolygonUuidForAnr
  });
  const showSaveAndRunValidationOption = !isCreateMode && (isSubmitWithUnsavedChangesModal || hasPendingOverlapFixSave);

  const handleOverlapFixed = useCallback<PolygonOverlapFixCallback>(
    async params => {
      const updatedPolygon = await onOverlapFixed?.(params);
      if (updatedPolygon != null) {
        preserveActiveTabOnNextPolygonSyncRef.current = updatedPolygon.primaryUuid ?? updatedPolygon.uuid ?? null;
        setHasPendingOverlapFixSave(true);
      }
      return updatedPolygon;
    },
    [onOverlapFixed]
  );

  const handleFixInEditor = useCallback(() => {
    setActiveTab("edit");
    setEditTabRequests(count => count + 1);
  }, []);

  const closeDrawer = useCallback(() => {
    onOpenChange?.(false);
  }, [onOpenChange]);

  const openSaveConfirmationModal = useCallback(
    (hasUnsavedChanges: boolean) => {
      setIsSubmitWithUnsavedChangesModal(!isCreateMode && (hasUnsavedChanges || hasPendingOverlapFixSave));
      setShowSaveConfirmationModal(true);
    },
    [hasPendingOverlapFixSave, isCreateMode]
  );

  const requestSaveConfirmationModal = useCallback(
    (hasUnsavedChanges: boolean) => {
      if (hasPendingOverlapFixSave && !isCreateMode && activeTab !== "edit") {
        setActiveTab("edit");
        setPendingOverlapFixSaveModal(true);
        return;
      }

      openSaveConfirmationModal(hasUnsavedChanges);
    },
    [activeTab, hasPendingOverlapFixSave, isCreateMode, openSaveConfirmationModal]
  );

  const handleSave = useCallback(
    async (onClose: () => void) => {
      if (saveEditContent == null) {
        onClose();
        return;
      }

      setIsSaving(true);
      try {
        const saved = await saveEditContent();
        if (saved != null) {
          setHasPendingOverlapFixSave(false);
          onClose();
        }
      } finally {
        setIsSaving(false);
      }
    },
    [saveEditContent]
  );

  const handleSaveAndRunValidation = useCallback(async () => {
    const succeeded = (await saveAndRunValidationRef.current?.()) ?? false;
    if (succeeded) {
      setHasPendingOverlapFixSave(false);
    }
  }, []);

  const handleSaveConfirmationModalChange = useCallback(
    (nextOpen: boolean) => {
      setShowSaveConfirmationModal(nextOpen);
      if (!nextOpen) {
        setIsSubmitWithUnsavedChangesModal(false);
        if (isCreateMode) {
          closeDrawer();
        }
      }
    },
    [closeDrawer, isCreateMode]
  );

  const handleRequestDeleteModal = useCallback(() => {
    if (selectedPolygon == null) {
      return;
    }

    deleteConfirmedRef.current = false;
    setDeletePayload({ polygons: [mapSitePolygonToTableRow(selectedPolygon, t)] });
  }, [selectedPolygon, t]);

  const handleRequestSubmitModal = useCallback(
    (hasUnsavedChanges: boolean) => {
      if (selectedPolygon == null) {
        return;
      }

      if (hasUnsavedChanges || hasPendingOverlapFixSave) {
        requestSaveConfirmationModal(hasUnsavedChanges);
        return;
      }

      setSubmitPayload({ polygons: [mapSitePolygonToTableRow(selectedPolygon, t)] });
    },
    [hasPendingOverlapFixSave, requestSaveConfirmationModal, selectedPolygon, t]
  );

  const handleDeleteConfirmationModalChange = useCallback(
    (nextOpen: boolean) => {
      if (nextOpen) {
        return;
      }

      const shouldCloseDrawer = deleteConfirmedRef.current;
      deleteConfirmedRef.current = false;
      setDeletePayload(null);
      if (shouldCloseDrawer) {
        closeDrawer();
      }
    },
    [closeDrawer]
  );

  return (
    <>
      <Drawer
        modal={false}
        trapFocus={false}
        open={open ?? false}
        closeOnInteractOutside={false}
        onOpenChange={onOpenChange}
        size="md"
        placement="start"
      >
        {({ onClose }) => (
          <>
            <FilterPanel
              title={polygon?.polygonUuid ? polygon?.polygonName ?? t("-") : t("New Polygon")}
              variant="fixed"
              onClose={onClose}
              className="h-full"
              content={
                <Flex className="h-full flex-col">
                  {polygon?.polygonUuid && (
                    <TabBar
                      key={`${drawerTabIdentityKey}-${defaultTab}-${editTabRequests}`}
                      onTabClick={(tabValue: string) => {
                        setActiveTab(tabValue);
                        if (tabValue === "comments") {
                          ApiSlice.pruneCache("auditStatuses");
                        }
                      }}
                      tabs={[
                        {
                          label: t("Edit"),
                          value: "edit"
                        },
                        {
                          label: t("System Validation"),
                          value: "systemValidation"
                        },
                        {
                          label: (
                            <Text className="flex items-center gap-2">
                              {t("Comments")}
                              <NumberBadge count={unreadCommentCount} variant="primary" />
                            </Text>
                          ),
                          value: "comments"
                        }
                      ]}
                      defaultValue={editTabRequests > 0 ? "edit" : defaultTab}
                      variant="panel"
                    />
                  )}
                  {activeTab === "edit" && (
                    <PolygonEditContent
                      polygon={selectedPolygon}
                      onClose={onClose}
                      onRegisterSave={registerSave}
                      onRegisterDelete={registerDelete}
                      onRegisterSubmit={registerSubmit}
                      onRegisterSaveAndRunValidation={registerSaveAndRunValidation}
                      onRegisterHasUnsavedChanges={registerHasUnsavedChanges}
                      onRegisterPolygonName={registerPolygonName}
                      onRegisterPlantStartDate={registerPlantStartDate}
                      onRegisterRequiredAttributes={registerRequiredAttributes}
                      onRequestDeleteModal={handleRequestDeleteModal}
                      onRequestSubmitModal={handleRequestSubmitModal}
                      onRequestAnrUploadModal={mode => setAnrPlotsModal({ kind: "upload", mode })}
                      onRequestAnrDeleteModal={() => setAnrPlotsModal({ kind: "delete" })}
                      isAnrPlotsOperating={isUploadingAnrPlots || isDeletingAnrPlots}
                      onRequestApproveModal={onRequestApproveModal}
                      onRequestInformationModal={onRequestInformationModal}
                      onSaved={onSaved}
                      onRunValidationWithResultsModal={onRunValidationWithResultsModal}
                      onValidationCleared={onValidationCleared}
                      onPolygonUpdated={onPolygonUpdated}
                      onUnsavedChangesInvalidatingValidationChange={setHasUnsavedChangesInvalidatingValidation}
                      onSuppressMapSelectionHighlightChange={onSuppressMapSelectionHighlightChange}
                    />
                  )}
                  {activeTab === "systemValidation" && (
                    <PolygonSystemValidationContent
                      siteUuid={resolvedSiteUuid}
                      polygon={selectedPolygon}
                      treatValidationAsNotStarted={hasUnsavedChangesInvalidatingValidation}
                      onOverlapFixed={handleOverlapFixed}
                      onRunValidation={onRunValidation}
                      onFixInEditor={handleFixInEditor}
                    />
                  )}
                  {activeTab === "comments" && (
                    <PolygonCommentContent
                      siteUuid={resolvedSiteUuid}
                      polygonUuid={selectedPolygon?.uuid}
                      polygonStatus={selectedPolygon?.status}
                    />
                  )}
                </Flex>
              }
              footer={
                activeTab !== "comments" && (
                  <ButtonGroup
                    buttons={[
                      {
                        id: "polygon-edit-cancel",
                        children: t("Cancel"),
                        variant: "secondary",
                        disabled: isSaving,
                        onClick: onClose
                      },
                      {
                        id: "polygon-edit-save",
                        children: t("Save"),
                        variant: "primary",
                        loading: isSaving,
                        disabled: isSaveDisabled || isSaving || isActionLocked,
                        onClick: () => {
                          if (hasPendingOverlapFixSave && !isCreateMode) {
                            requestSaveConfirmationModal(hasUnsavedChangesRef.current?.() ?? false);
                            return;
                          }

                          if (!isCreateMode && hasUnsavedChangesRef.current?.() === false) {
                            onClose();
                            return;
                          }

                          if (activeTab !== "edit" || saveEditContent == null) {
                            void handleSave(onClose);
                            return;
                          }

                          requestSaveConfirmationModal(hasUnsavedChangesRef.current?.() ?? false);
                        }
                      }
                    ]}
                  />
                )
              }
            />
          </>
        )}
      </Drawer>

      <SavePolygon
        open={showSaveConfirmationModal}
        onOpenChange={handleSaveConfirmationModalChange}
        polygon={{ polygonName: saveConfirmationPolygonName } as unknown as PolygonTableRow}
        showSaveAndRunValidation={showSaveAndRunValidationOption}
        onSave={() => void handleSave(closeDrawer)}
        onSaveAndRunValidation={showSaveAndRunValidationOption ? () => void handleSaveAndRunValidation() : undefined}
      />

      <DeletePolygon
        modal={false}
        open={deletePayload != null}
        onOpenChange={handleDeleteConfirmationModalChange}
        polygons={deletePayload?.polygons ?? []}
        onDelete={() => {
          deleteConfirmedRef.current = true;
          return deletePolygonRef.current?.();
        }}
      />

      <SubmitPolygonConfirmation
        modal={false}
        open={submitPayload != null}
        onOpenChange={open => {
          if (!open) {
            setSubmitPayload(null);
          }
        }}
        polygons={submitPayload?.polygons ?? []}
        onSubmit={comment => submitPolygonRef.current?.(comment)}
      />

      <UploadAnrMonitoringPlots
        open={anrPlotsModal?.kind === "upload"}
        mode={anrPlotsModal?.kind === "upload" ? anrPlotsModal.mode : "upload"}
        isSaving={isUploadingAnrPlots}
        onOpenChange={nextOpen => {
          if (!nextOpen) {
            setAnrPlotsModal(current => (current?.kind === "upload" ? null : current));
          }
        }}
        onSave={file =>
          uploadAnrPlotFile(file, anrPlotsModal?.kind === "upload" ? anrPlotsModal.mode : "upload").then(isSaved => {
            if (isSaved) {
              setAnrPlotsModal(null);
            }
            return isSaved;
          })
        }
      />

      <DeleteAnrMonitoringPlots
        open={anrPlotsModal?.kind === "delete"}
        isDeleting={isDeletingAnrPlots}
        onOpenChange={nextOpen => {
          if (!nextOpen) {
            setAnrPlotsModal(current => (current?.kind === "delete" ? null : current));
          }
        }}
        onDelete={() =>
          deleteAnrPlotFile().then(isDeleted => {
            if (isDeleted) {
              setAnrPlotsModal(null);
            }
            return isDeleted;
          })
        }
      />
    </>
  );
};

export default PolygonEditDrawer;
