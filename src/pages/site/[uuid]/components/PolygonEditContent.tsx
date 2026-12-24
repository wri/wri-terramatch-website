import type { DateValue } from "@ark-ui/react";
import { Flex, Text } from "@chakra-ui/react";
import { CalendarDate } from "@internationalized/date";
import { useT } from "@transifex/react";
import { format } from "date-fns";
import { noop } from "lodash";
import React, { FC, useCallback, useEffect, useMemo, useRef, useState } from "react";

import {
  downloadGeoJsonFile,
  downloadPolygonGeoJson,
  extractGeoJsonFromResponse,
  formatFileName
} from "@/components/elements/Map-mapbox/utils";
import {
  AnrPlotFileFormat,
  downloadAnrPlotGeometryFile,
  loadAnrPlotGeometryGeoJson,
  useAnrPlotGeometry
} from "@/connections/AnrPlotGeometry";
import { pruneBoundingBoxesCache } from "@/connections/BoundingBox";
import { usePolygonAttributeDefinitions } from "@/connections/PolygonAttributeDefinitions";
import { updatePolygonVersionAsync, useListPolygonVersions } from "@/connections/PolygonVersion";
import {
  bulkUpdateSitePolygonStatus,
  deleteSitePolygon,
  PolygonStatus,
  pruneSitePolygonsCache
} from "@/connections/SitePolygons";
import { useMyUser } from "@/connections/User";
import { POLYGON_APPROVED, POLYGON_PENDING_APPROVAL } from "@/constants/polygonStatuses";
import { useAnrMapOverlayOptional } from "@/context/anrMapOverlay.provider";
import { Framework, useFrameworkContext } from "@/context/framework.provider";
import { useMapAreaContext } from "@/context/mapArea.provider";
import { runWithPolygonActionLock, usePolygonActionLocked } from "@/context/polygonActionLock.store";
import { SitePolygonLightDto } from "@/generated/v3/researchService/researchServiceSchemas";
import { useRestorationPracticeOptions } from "@/hooks/translation/useRestorationPracticeOptions";
import { useTargetLandUseOptions } from "@/hooks/translation/useTargetLandUseOptions";
import { useTreeDistributionOptions } from "@/hooks/translation/useTreeDistributionOptions";
import { useIsAdmin } from "@/hooks/useIsAdmin";
import { useLatestRef } from "@/hooks/useLatestRef";
import Button from "@/redesignComponents/actions/Buttons/Button/Button";
import MultiActionButton from "@/redesignComponents/actions/Buttons/MultiActionButton/MultiActionButton";
import Accordion from "@/redesignComponents/containers/Accordion/Accordion";
import AccordionHeader from "@/redesignComponents/containers/Accordion/AccordionHeader";
import LoadingTable from "@/redesignComponents/dataDisplay/Table/components/LoadingTable";
import Table from "@/redesignComponents/dataDisplay/Table/Table";
import Switch from "@/redesignComponents/Forms/Actions/Switch/Switch";
import DatePickerInput from "@/redesignComponents/Forms/Inputs/DateInputs/DatePickerInput/DatePickerInput";
import InputWithUnits from "@/redesignComponents/Forms/Inputs/InputWithUnits";
import SelectInput from "@/redesignComponents/Forms/Inputs/SelectInput";
import TextInput from "@/redesignComponents/Forms/Inputs/TextInput";
import { RefreshIcon, UploadIcon } from "@/redesignComponents/foundations/Icons";
import FloatingActionToolbar from "@/redesignComponents/navigation/Toolbar/FloatingActionToolbar";
import { showToast } from "@/redesignComponents/status/Toast/showToast";
import ApiSlice from "@/store/apiSlice";
import { getPolygonAnalyticsContext, trackPolygonEvent } from "@/utils/ga4";
import Log from "@/utils/log";
import { trackPolygonDownloaded, trackPolygonStatusChanged, trackPolygonSubmitted } from "@/utils/polygonAnalytics";
import { isSitePolygonEligibleForAnrMonitoringPlots } from "@/utils/sitePolygonAnrEligibility";
import { getSingleSitePolygonApproveTooltip, isSitePolygonApprovable } from "@/utils/sitePolygonReview";
import { getSingleSitePolygonSubmitTooltip, isSitePolygonSubmittable } from "@/utils/sitePolygonSubmit";

import {
  closePolygonProgressToast,
  completePolygonProgressToast,
  getDeletingProgressLabel,
  getDownloadingPolygonsProgressLabel,
  getPolygonOperationToastLabels,
  getSubmittingProgressLabel,
  POLYGON_TOAST_IDS,
  showPolygonCompleteToast,
  showPolygonErrorToast,
  showPolygonProgressToast
} from "../utils/polygonOperationToasts";
import DisturbanceReportedBanner from "./DisturbanceReportedBanner";
import type {
  PolygonRunValidationWithResultsCallback,
  PolygonSaveCallback,
  PolygonValidationClearedCallback
} from "./polygonEdit.types";
import {
  type PolygonEditFormValues,
  type SavePolygonFlowOptions,
  hasUnsavedFormChanges,
  hasUnsavedValidatedFormChanges,
  isValidPlantStartDate,
  isValidPolygonName,
  prunePolygonValidationCache,
  resolveGeometryPolygonUuidAfterSave,
  runPolygonCacheCleanup,
  saveExistingPolygonVersion,
  saveNewSitePolygon
} from "./polygonEditSave";
import {
  getMissingRequiredPolygonAttribute,
  hasRequiredPolygonAttributes,
  normalizeTargetSystem
} from "./polygonEditValidation";
import { normalizeSubmissionCycle, SUBMISSION_CYCLE_LABELS, SUBMISSION_CYCLE_OPTIONS } from "./polygonFilter.constants";
import {
  buildCustomAttributeFormValues,
  selectActiveCustomAttributeDefinitions
} from "./polygonOptionalAttributes/mappers";
import OptionalAttributesAccordion from "./polygonOptionalAttributes/OptionalAttributesAccordion";
import type { CustomAttributeFormValues } from "./polygonOptionalAttributes/types";
import SubmissionValidationTags from "./SubmissionValidationTags";

type PolygonEditContentProps = {
  polygon?: SitePolygonLightDto;
  onClose?: () => void;
  onRegisterSave?: (saveHandler: (options?: SavePolygonFlowOptions) => Promise<SitePolygonLightDto | null>) => void;
  onRegisterDelete: (deleteHandler: () => Promise<void>) => void;
  onRegisterSubmit: (submitHandler: (comment: string) => Promise<void>) => void;
  onRegisterSaveAndRunValidation?: (saveAndRunValidationHandler: () => Promise<boolean>) => void;
  onRegisterHasUnsavedChanges?: (hasUnsavedChanges: () => boolean) => void;
  onRegisterPolygonName?: (getPolygonName: () => string) => void;
  onRegisterPlantStartDate?: (hasPlantStartDate: () => boolean) => void;
  onRegisterRequiredAttributes?: (hasRequiredAttributes: () => boolean) => void;
  onRequestDeleteModal: () => void;
  onRequestSubmitModal: (hasUnsavedChanges: boolean) => void;
  onRequestAnrUploadModal?: (mode: "upload" | "replace") => void;
  onRequestAnrDeleteModal?: () => void;
  isAnrPlotsOperating?: boolean;
  onRequestApproveModal?: () => void;
  onRequestInformationModal?: () => void;
  onSaved?: PolygonSaveCallback;
  onRunValidationWithResultsModal?: PolygonRunValidationWithResultsCallback;
  onValidationCleared?: PolygonValidationClearedCallback;
  onPolygonUpdated?: (polygon: SitePolygonLightDto) => void;
  onUnsavedChangesInvalidatingValidationChange?: (value: boolean) => void;
  onSuppressMapSelectionHighlightChange?: (value: boolean) => void;
};

type PolygonVersionRow = SitePolygonLightDto & { id: string };

type AnrPlotDownloadFormat = "geojson" | AnrPlotFileFormat;

type PolygonEditAccordionSection = "details" | "optional-attributes" | "monitoring-plots" | "versions";

const isoStringToDateValue = (value: string | null | undefined): DateValue[] => {
  if (value == null || value === "") return [];
  const [year, month, day] = value.split("T")[0].split("-").map(Number);
  if (![year, month, day].every(part => Number.isFinite(part) && part > 0)) return [];
  return [new CalendarDate(year, month, day)];
};

const dateValueToIsoString = (value: DateValue | undefined): string | undefined => {
  if (value == null) return undefined;
  const mm = String(value.month).padStart(2, "0");
  const dd = String(value.day).padStart(2, "0");
  return `${value.year}-${mm}-${dd}T00:00:00.000Z`;
};

const waitForMapEditCleanup = async (): Promise<void> => {
  await new Promise<void>(resolve => {
    if (typeof requestAnimationFrame === "function") {
      requestAnimationFrame(() => resolve());
      return;
    }
    setTimeout(resolve, 0);
  });
};

const getPolygonNameForDisplay = (formName: string, polygon?: SitePolygonLightDto): string => {
  const trimmed = formName.trim();
  if (trimmed.length > 0) return trimmed;
  return polygon?.name?.trim() ?? "";
};

const hasPlantStartDateForDisplay = (formDate: DateValue[], polygon?: SitePolygonLightDto): boolean => {
  if (formDate.length > 0) return true;
  const plantStart = polygon?.plantStart;
  return plantStart != null && plantStart !== "";
};

const buildFormValuesFromPolygon = (source: SitePolygonLightDto | undefined): PolygonEditFormValues => ({
  polygonName: source?.name ?? "",
  plantStartDate: isoStringToDateValue(source?.plantStart),
  restorationPractice: source?.practice ?? [],
  targetLandUseSystem: normalizeTargetSystem(source?.targetSys),
  treeDistribution: source?.distr ?? [],
  treesPlanted: source?.numTrees != null ? String(source.numTrees) : "",
  submissionCycle: normalizeSubmissionCycle(source?.submissionCycle),
  customAttributes: {}
});

const applyFormValuesToState = (
  values: PolygonEditFormValues,
  setters: {
    setPolygonName: (value: string) => void;
    setPlantStartDate: (value: DateValue[]) => void;
    setRestorationPractice: (value: string[]) => void;
    setTargetLandUseSystem: (value: string[]) => void;
    setTreeDistribution: (value: string[]) => void;
    setTreesPlanted: (value: string) => void;
    setSubmissionCycle: (value: string[]) => void;
    setCustomAttributes: (value: CustomAttributeFormValues) => void;
  }
): void => {
  setters.setPolygonName(values.polygonName);
  setters.setPlantStartDate(values.plantStartDate);
  setters.setRestorationPractice(values.restorationPractice);
  setters.setTargetLandUseSystem(values.targetLandUseSystem);
  setters.setTreeDistribution(values.treeDistribution);
  setters.setTreesPlanted(values.treesPlanted);
  setters.setSubmissionCycle(values.submissionCycle);
  setters.setCustomAttributes(values.customAttributes);
};

const PolygonEditContent: FC<PolygonEditContentProps> = ({
  polygon,
  onClose,
  onRegisterSave,
  onRegisterDelete,
  onRegisterSubmit,
  onRegisterSaveAndRunValidation,
  onRegisterHasUnsavedChanges,
  onRegisterPolygonName,
  onRegisterPlantStartDate,
  onRegisterRequiredAttributes,
  onRequestDeleteModal,
  onRequestSubmitModal,
  onRequestAnrUploadModal,
  onRequestAnrDeleteModal,
  isAnrPlotsOperating = false,
  onRequestApproveModal,
  onRequestInformationModal,
  onSaved,
  onRunValidationWithResultsModal,
  onValidationCleared,
  onPolygonUpdated,
  onUnsavedChangesInvalidatingValidationChange,
  onSuppressMapSelectionHighlightChange
}) => {
  const t = useT();
  const isAdmin = useIsAdmin();
  const [, { hasAdminRole }] = useMyUser();
  const isActionLocked = usePolygonActionLocked();
  const { framework } = useFrameworkContext();
  const [, { data: customAttributeDefinitionsData }] = usePolygonAttributeDefinitions({
    frameworkKey: framework,
    enabled: framework !== Framework.UNDEFINED
  });
  const activeCustomAttributeDefinitions = useMemo(
    () => selectActiveCustomAttributeDefinitions(customAttributeDefinitionsData),
    [customAttributeDefinitionsData]
  );
  const toastLabels = useMemo(() => getPolygonOperationToastLabels(t), [t]);
  const showStatusToast = useCallback((type: "success" | "error" | "warning", label: string) => {
    if (type === "error") {
      showPolygonErrorToast(label);
      return;
    }
    if (type === "success") {
      showPolygonCompleteToast(label);
      return;
    }
    showToast({ label, type: "warning", placement: "bottom", duration: 5000 });
  }, []);
  const {
    polygonGeometryEdit,
    draftPolygonGeometry,
    siteData,
    setIsUserDrawingEnabled,
    setDraftPolygonGeometry,
    setPolygonGeometryEdit,
    setEditPolygon,
    setShouldRefetchPolygonData,
    closeMapPopups,
    invalidatePolygonMapTiles,
    setSelectedPolyVersion,
    setPreviewVersion,
    setStatusSelectedPolygon
  } = useMapAreaContext();
  const [polygonName, setPolygonName] = useState("");
  const [plantStartDate, setPlantStartDate] = useState<DateValue[]>([]);
  const [restorationPractice, setRestorationPractice] = useState<string[]>([]);
  const [targetLandUseSystem, setTargetLandUseSystem] = useState<string[]>([]);
  const [treeDistribution, setTreeDistribution] = useState<string[]>([]);
  const [submissionCycle, setSubmissionCycle] = useState<string[]>([]);
  const [treesPlanted, setTreesPlanted] = useState("");
  const [customAttributes, setCustomAttributes] = useState<CustomAttributeFormValues>({});
  const [plotsVisible, setPlotsVisible] = useState(false);
  const [isVersionUpdating, setIsVersionUpdating] = useState(false);
  const [openAccordionSection, setOpenAccordionSection] = useState<PolygonEditAccordionSection | null>("details");
  const [stickyDisturbanceReportUuid, setStickyDisturbanceReportUuid] = useState<string | null>(null);
  const formBaselineRef = useRef<PolygonEditFormValues | null>(null);

  const polygonIdentityKey = polygon?.primaryUuid ?? polygon?.uuid ?? "";

  useEffect(() => {
    setStickyDisturbanceReportUuid(polygon?.disturbanceReportUuid ?? null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [polygonIdentityKey]);

  useEffect(() => {
    if (polygon?.disturbanceReportUuid != null && polygon.disturbanceReportUuid !== "") {
      setStickyDisturbanceReportUuid(polygon.disturbanceReportUuid);
    }
  }, [polygon?.disturbanceReportUuid]);

  const handleAccordionOpenChange = useCallback(
    (section: PolygonEditAccordionSection) => (open: boolean) => {
      if (open) {
        setOpenAccordionSection(section);
        return;
      }
      setOpenAccordionSection(current => (current === section ? null : current));
    },
    []
  );

  const handleCustomAttributeChange = useCallback((key: string, value: string[]) => {
    setCustomAttributes(current => ({ ...current, [key]: value }));
  }, []);

  const sitePolygonUuid = polygon?.uuid ?? "";
  const geometryPolygonUuid = polygon?.polygonUuid ?? "";
  const polygonStatus = polygon?.status ?? undefined;
  const isCreateMode = polygon?.primaryUuid == null || polygon.primaryUuid === "";
  const isPolygonSubmittable = isSitePolygonSubmittable(polygon);
  const submitTooltip = getSingleSitePolygonSubmitTooltip(polygon, t);
  const isPolygonApprovable = isSitePolygonApprovable(polygon);
  const approveTooltip = getSingleSitePolygonApproveTooltip(polygon, t);
  const shouldMapEditPolygon = openAccordionSection !== "monitoring-plots";
  const resolvedSiteUuid = polygon?.siteId ?? (siteData != null && "uuid" in siteData ? siteData.uuid : "");
  const geometryChanged =
    !isCreateMode &&
    polygonGeometryEdit?.polygonUuid === geometryPolygonUuid &&
    polygonGeometryEdit.isDirty &&
    polygonGeometryEdit.currentGeometry != null;
  const isAnrEligible = useMemo(() => isSitePolygonEligibleForAnrMonitoringPlots(polygon), [polygon]);
  const anrMapOverlay = useAnrMapOverlayOptional();
  // Overlay context identity changes when this effect updates it; read via ref to avoid a sync loop.
  const anrMapOverlayRef = useLatestRef(anrMapOverlay);

  const [anrConnectionReady, { data: anrPlotGeometry, isLoading: isAnrPlotGeometryLoading }] = useAnrPlotGeometry({
    sitePolygonUuid,
    enabled: sitePolygonUuid !== "" && isAnrEligible
  });
  const hasAnrPlotGeometry = (anrPlotGeometry?.geojson?.features?.length ?? 0) > 0;
  const isAnrLoading = isAnrEligible && sitePolygonUuid !== "" && (!anrConnectionReady || isAnrPlotGeometryLoading);

  const primaryUuid = polygon?.primaryUuid ?? undefined;
  const [isVersionsLoaded, { data: versionsData, refetch: refetchVersions }] = useListPolygonVersions({
    uuid: primaryUuid,
    enabled: primaryUuid != null
  });
  const isLoadingVersions = !isVersionsLoaded;

  const restorationOptions = useRestorationPracticeOptions();
  const targetOptions = useTargetLandUseOptions();
  const treeOptions = useTreeDistributionOptions();
  const formattedArea = useMemo(
    () => polygon?.calcArea?.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) ?? "",
    [polygon?.calcArea]
  );
  const versionRows = useMemo<PolygonVersionRow[]>(
    () => (versionsData ?? []).map(version => ({ ...version, id: version.uuid ?? version.polygonUuid ?? "" })),
    [versionsData]
  );
  useEffect(() => {
    const baseline = buildFormValuesFromPolygon(polygon);
    formBaselineRef.current = baseline;
    applyFormValuesToState(baseline, {
      setPolygonName,
      setPlantStartDate,
      setRestorationPractice,
      setTargetLandUseSystem,
      setTreeDistribution,
      setTreesPlanted,
      setSubmissionCycle,
      setCustomAttributes
    });
  }, [polygon]);

  useEffect(() => {
    const values = buildCustomAttributeFormValues(activeCustomAttributeDefinitions, polygon?.customAttributes);
    setCustomAttributes(values);
    if (formBaselineRef.current != null) {
      formBaselineRef.current = { ...formBaselineRef.current, customAttributes: values };
    }
  }, [polygon, activeCustomAttributeDefinitions]);

  const onSavedRef = useLatestRef(onSaved);
  const onCloseRef = useLatestRef(onClose);
  const onPolygonUpdatedRef = useLatestRef(onPolygonUpdated);
  const onValidationClearedRef = useLatestRef(onValidationCleared);
  const refetchVersionsRef = useLatestRef(refetchVersions);

  const getFormValues = useCallback(
    (): PolygonEditFormValues => ({
      polygonName,
      plantStartDate,
      restorationPractice,
      targetLandUseSystem,
      treeDistribution,
      treesPlanted,
      submissionCycle,
      customAttributes
    }),
    [
      polygonName,
      plantStartDate,
      restorationPractice,
      targetLandUseSystem,
      treeDistribution,
      treesPlanted,
      submissionCycle,
      customAttributes
    ]
  );
  const getFormValuesRef = useLatestRef(getFormValues);

  const getRequiredAttributesError = useCallback((): string | null => {
    switch (getMissingRequiredPolygonAttribute({ restorationPractice, targetLandUseSystem, treeDistribution })) {
      case "restorationPractice":
        return t("Restoration practice is required");
      case "targetLandUse":
        return t("Target land use is required");
      case "treeDistribution":
        return t("Tree distribution is required");
      default:
        return null;
    }
  }, [restorationPractice, t, targetLandUseSystem, treeDistribution]);

  const updateFormBaseline = useCallback(() => {
    formBaselineRef.current = getFormValuesRef.current();
  }, [getFormValuesRef]);

  const finalizeSuccessfulSave = useCallback(
    async (
      savedPolygon: SitePolygonLightDto,
      options: {
        geometryChanged: boolean;
        refetchVersionsList: boolean;
        clearsValidation: boolean;
        previousPolygonUuid?: string | null;
        closeOnSave?: boolean;
      }
    ) => {
      runPolygonCacheCleanup({
        polygonUuid: savedPolygon.polygonUuid,
        previousPolygonUuid: options.previousPolygonUuid,
        geometryChanged: options.geometryChanged,
        invalidatePolygonMapTiles
      });
      setIsUserDrawingEnabled(false);
      setDraftPolygonGeometry(undefined);
      setPolygonGeometryEdit(undefined);
      setShouldRefetchPolygonData(true);
      await waitForMapEditCleanup();
      onPolygonUpdatedRef.current?.(savedPolygon);
      if (options.refetchVersionsList) {
        await refetchVersionsRef.current?.();
      }
      await onSavedRef.current?.();
      if (options.clearsValidation && savedPolygon.polygonUuid != null && savedPolygon.polygonUuid !== "") {
        await onValidationClearedRef.current?.([savedPolygon.polygonUuid]);
      }
      updateFormBaseline();
      if (options.closeOnSave !== false) {
        onCloseRef.current?.();
      }
      return savedPolygon;
    },
    [
      invalidatePolygonMapTiles,
      onCloseRef,
      onPolygonUpdatedRef,
      onSavedRef,
      onValidationClearedRef,
      refetchVersionsRef,
      setDraftPolygonGeometry,
      setIsUserDrawingEnabled,
      setPolygonGeometryEdit,
      setShouldRefetchPolygonData,
      updateFormBaseline
    ]
  );

  const checkHasUnsavedChanges = useCallback(
    () => hasUnsavedFormChanges(formBaselineRef.current, getFormValues(), geometryChanged, dateValueToIsoString),
    [geometryChanged, getFormValues]
  );

  const hasUnsavedChangesInvalidatingValidation = isAdmin
    ? hasUnsavedValidatedFormChanges(formBaselineRef.current, getFormValues(), geometryChanged, dateValueToIsoString)
    : checkHasUnsavedChanges();

  useEffect(() => {
    onUnsavedChangesInvalidatingValidationChange?.(hasUnsavedChangesInvalidatingValidation);
  }, [hasUnsavedChangesInvalidatingValidation, onUnsavedChangesInvalidatingValidationChange]);

  const handleRequestSubmit = useCallback(() => {
    onRequestSubmitModal(checkHasUnsavedChanges());
  }, [checkHasUnsavedChanges, onRequestSubmitModal]);

  const saveNewPolygonFlow = useCallback(
    async (options?: SavePolygonFlowOptions): Promise<SitePolygonLightDto | null> => {
      if (draftPolygonGeometry == null) {
        showStatusToast("error", t("Draw a polygon before saving"));
        return null;
      }
      if (!isValidPolygonName(polygonName)) {
        showStatusToast("error", t("Polygon name is required"));
        return null;
      }
      if (!isValidPlantStartDate(plantStartDate)) {
        showStatusToast("error", t("Plant start date is required"));
        return null;
      }
      const requiredAttributesError = getRequiredAttributesError();
      if (requiredAttributesError != null) {
        showStatusToast("error", requiredAttributesError);
        return null;
      }
      if (resolvedSiteUuid == null || resolvedSiteUuid === "") {
        showStatusToast("error", t("Missing site information"));
        return null;
      }

      showPolygonProgressToast(toastLabels.savingChangesProgress, POLYGON_TOAST_IDS.savingChanges);

      try {
        const createdPolygon = await saveNewSitePolygon({
          siteId: resolvedSiteUuid,
          geometry: draftPolygonGeometry,
          form: getFormValues(),
          dateValueToIso: dateValueToIsoString,
          isAdmin
        });
        const savedPolygon = await finalizeSuccessfulSave(createdPolygon, {
          geometryChanged: true,
          refetchVersionsList: false,
          clearsValidation: false,
          closeOnSave: options?.closeOnSave
        });
        if (options?.deferSuccessToast) {
          closePolygonProgressToast(POLYGON_TOAST_IDS.savingChanges);
        } else {
          completePolygonProgressToast(POLYGON_TOAST_IDS.savingChanges, toastLabels.savingChangesComplete);
        }
        return savedPolygon;
      } catch {
        closePolygonProgressToast(POLYGON_TOAST_IDS.savingChanges);
        showPolygonErrorToast(t("Error Creating Polygon"));
        return null;
      }
    },
    [
      draftPolygonGeometry,
      finalizeSuccessfulSave,
      getFormValues,
      getRequiredAttributesError,
      isAdmin,
      plantStartDate,
      polygonName,
      resolvedSiteUuid,
      showStatusToast,
      t,
      toastLabels
    ]
  );

  const saveExistingPolygonFlow = useCallback(
    async (options?: SavePolygonFlowOptions): Promise<SitePolygonLightDto | null> => {
      if (polygon?.primaryUuid == null || polygon.primaryUuid === "") {
        showStatusToast("error", t("Missing polygon information"));
        return null;
      }
      if (!isValidPolygonName(polygonName)) {
        showStatusToast("error", t("Polygon name is required"));
        return null;
      }
      if (!isValidPlantStartDate(plantStartDate)) {
        showStatusToast("error", t("Plant start date is required"));
        return null;
      }
      const requiredAttributesError = getRequiredAttributesError();
      if (requiredAttributesError != null) {
        showStatusToast("error", requiredAttributesError);
        return null;
      }
      if (geometryChanged && (polygon.siteId == null || polygon.siteId === "")) {
        showStatusToast("error", t("Missing site information"));
        return null;
      }

      showPolygonProgressToast(toastLabels.savingChangesProgress, POLYGON_TOAST_IDS.savingChanges);

      try {
        const previousPolygonUuid = geometryPolygonUuid !== "" ? geometryPolygonUuid : undefined;
        // Read before the save: finalizing it resets the baseline.
        const attributesChanged = hasUnsavedFormChanges(
          formBaselineRef.current,
          getFormValues(),
          false,
          dateValueToIsoString
        );
        const updatedPolygon = await saveExistingPolygonVersion({
          primaryUuid: polygon.primaryUuid,
          siteId: polygon.siteId as string,
          form: getFormValues(),
          geometryChanged,
          currentGeometry: polygonGeometryEdit?.currentGeometry,
          dateValueToIso: dateValueToIsoString,
          isAdmin,
          customAttributeDefinitions: activeCustomAttributeDefinitions
        });
        const savedPolygon = await finalizeSuccessfulSave(updatedPolygon, {
          geometryChanged,
          refetchVersionsList: true,
          clearsValidation: updatedPolygon.validationStatus == null,
          previousPolygonUuid,
          closeOnSave: options?.closeOnSave
        });
        if (geometryChanged && polygon.siteId != null && polygon.siteId !== "") {
          trackPolygonEvent("polygon_shape_edited", {
            ...getPolygonAnalyticsContext({ entityType: "site", entityId: polygon.siteId }),
            polygon_id: savedPolygon.polygonUuid ?? previousPolygonUuid
          });
        }
        if (attributesChanged && polygon.siteId != null && polygon.siteId !== "") {
          trackPolygonEvent("polygon_attributes_edited", {
            ...getPolygonAnalyticsContext({ entityType: "site", entityId: polygon.siteId }),
            polygon_id: previousPolygonUuid ?? savedPolygon.polygonUuid,
            entry_point: "edit_panel"
          });
        }
        if (options?.deferSuccessToast) {
          closePolygonProgressToast(POLYGON_TOAST_IDS.savingChanges);
        } else {
          completePolygonProgressToast(POLYGON_TOAST_IDS.savingChanges, toastLabels.savingChangesComplete);
        }
        return savedPolygon;
      } catch {
        closePolygonProgressToast(POLYGON_TOAST_IDS.savingChanges);
        showPolygonErrorToast(t("Error Creating Polygon Version"));
        return null;
      }
    },
    [
      activeCustomAttributeDefinitions,
      finalizeSuccessfulSave,
      geometryChanged,
      geometryPolygonUuid,
      getFormValues,
      getRequiredAttributesError,
      isAdmin,
      polygon?.primaryUuid,
      polygon?.siteId,
      polygonGeometryEdit?.currentGeometry,
      plantStartDate,
      polygonName,
      showStatusToast,
      t,
      toastLabels
    ]
  );

  const savePolygonData = useCallback(
    (options?: SavePolygonFlowOptions): Promise<SitePolygonLightDto | null> =>
      runWithPolygonActionLock(() => (isCreateMode ? saveNewPolygonFlow(options) : saveExistingPolygonFlow(options))),
    [isCreateMode, saveExistingPolygonFlow, saveNewPolygonFlow]
  );

  useEffect(() => {
    setPlotsVisible(false);
  }, [sitePolygonUuid]);

  useEffect(() => {
    if (!hasAnrPlotGeometry) {
      setPlotsVisible(false);
    }
  }, [hasAnrPlotGeometry]);

  useEffect(() => {
    if (!isAnrEligible) {
      setPlotsVisible(false);
      setOpenAccordionSection(current => (current === "monitoring-plots" ? "details" : current));
    }
  }, [isAnrEligible]);

  useEffect(() => {
    if (isCreateMode || geometryPolygonUuid === "") {
      onSuppressMapSelectionHighlightChange?.(false);
      return;
    }

    onSuppressMapSelectionHighlightChange?.(!shouldMapEditPolygon);
    setEditPolygon({
      isOpen: shouldMapEditPolygon,
      uuid: shouldMapEditPolygon ? geometryPolygonUuid : "",
      primaryUuid: shouldMapEditPolygon ? primaryUuid : undefined,
      status: shouldMapEditPolygon ? polygonStatus : undefined
    });

    if (!shouldMapEditPolygon) {
      setIsUserDrawingEnabled(false);
      setPolygonGeometryEdit(undefined);
    }
  }, [
    geometryPolygonUuid,
    isCreateMode,
    onSuppressMapSelectionHighlightChange,
    polygonStatus,
    primaryUuid,
    setEditPolygon,
    setIsUserDrawingEnabled,
    setPolygonGeometryEdit,
    shouldMapEditPolygon
  ]);

  useEffect(
    () => () => {
      onSuppressMapSelectionHighlightChange?.(false);
    },
    [onSuppressMapSelectionHighlightChange]
  );

  useEffect(() => {
    const overlay = anrMapOverlayRef.current;
    if (overlay == null) return;

    const isMonitoringPlotsSectionActive = openAccordionSection === "monitoring-plots";
    const canShowAnrPlots = isAnrEligible && hasAnrPlotGeometry;
    overlay.setDrawerOpen(true);
    overlay.setAnrTabActive(canShowAnrPlots && isMonitoringPlotsSectionActive);
    overlay.setShowPlotsOnMap(canShowAnrPlots && isMonitoringPlotsSectionActive && plotsVisible);

    if (sitePolygonUuid !== "" && geometryPolygonUuid !== "") {
      overlay.syncDrawerSelection({
        sitePolygonUuid,
        geometryPolygonUuid,
        polygonName: polygon?.name ?? null
      });
    }
  }, [
    anrMapOverlayRef,
    geometryPolygonUuid,
    hasAnrPlotGeometry,
    isAnrEligible,
    openAccordionSection,
    plotsVisible,
    polygon?.name,
    sitePolygonUuid
  ]);

  useEffect(
    () => () => {
      anrMapOverlayRef.current?.resetAnrMapOverlay();
    },
    [anrMapOverlayRef]
  );

  useEffect(() => {
    if (openAccordionSection !== "monitoring-plots") {
      setPlotsVisible(false);
    }
  }, [openAccordionSection]);

  const downloadMonitoringPlots = useCallback(
    async (format: AnrPlotDownloadFormat) => {
      if (sitePolygonUuid === "" || !isAnrEligible) {
        showStatusToast("error", t("ANR monitoring plots are not available for this polygon"));
        return;
      }

      showPolygonProgressToast(toastLabels.downloadingSamplePlotsProgress, POLYGON_TOAST_IDS.downloadingSamplePlots);

      try {
        if (format === "geojson") {
          const response = await loadAnrPlotGeometryGeoJson({ sitePolygonUuid });
          const geojson = extractGeoJsonFromResponse(response.data);
          if (geojson == null) {
            throw new Error("Failed to extract ANR monitoring plots GeoJSON");
          }
          downloadGeoJsonFile(geojson, formatFileName(`${polygon?.name ?? "polygon"}_anr_monitoring_plots`));
        } else {
          await downloadAnrPlotGeometryFile(sitePolygonUuid, format);
        }
        if (resolvedSiteUuid !== "" && geometryPolygonUuid !== "") {
          trackPolygonDownloaded({
            entityUuid: resolvedSiteUuid,
            polygonType: "monitoring_plot",
            fileFormat: format,
            polygonId: geometryPolygonUuid,
            polygonCount: 1
          });
        }
        completePolygonProgressToast(
          POLYGON_TOAST_IDS.downloadingSamplePlots,
          toastLabels.downloadingSamplePlotsComplete
        );
      } catch (error) {
        Log.error("Error downloading ANR monitoring plots:", error);
        closePolygonProgressToast(POLYGON_TOAST_IDS.downloadingSamplePlots);
        showPolygonErrorToast(t("Error Downloading ANR Monitoring Plots"));
      }
    },
    [
      geometryPolygonUuid,
      isAnrEligible,
      polygon?.name,
      resolvedSiteUuid,
      showStatusToast,
      sitePolygonUuid,
      t,
      toastLabels
    ]
  );

  const makeVersionActive = useCallback(
    async (version: SitePolygonLightDto) => {
      if (version.uuid == null || version.uuid === "") {
        showStatusToast("error", t("Missing polygon version information"));
        return;
      }

      if (version.isActive) {
        showStatusToast("warning", t("Polygon version is already active"));
        return;
      }

      try {
        setIsVersionUpdating(true);
        const previousGeometryUuid = geometryPolygonUuid;
        const updatedVersion = await updatePolygonVersionAsync(version.uuid, { isActive: true });

        setPolygonGeometryEdit(undefined);
        setSelectedPolyVersion(undefined);
        setPreviewVersion(false);

        pruneSitePolygonsCache();
        prunePolygonValidationCache(previousGeometryUuid, updatedVersion.polygonUuid);
        if (previousGeometryUuid !== "") {
          ApiSlice.pruneCache("geojsonExports", [previousGeometryUuid]);
        }
        if (updatedVersion.polygonUuid != null && updatedVersion.polygonUuid !== "") {
          ApiSlice.pruneCache("geojsonExports", [updatedVersion.polygonUuid]);
        }
        pruneBoundingBoxesCache();
        invalidatePolygonMapTiles();

        await refetchVersions?.();
        await onSaved?.();
        onPolygonUpdated?.(updatedVersion);
        setStatusSelectedPolygon(updatedVersion.status ?? "");
        setShouldRefetchPolygonData(true);

        showStatusToast("success", t("Polygon Version Updated Successfully"));
      } catch (error) {
        showStatusToast("error", t("Error Updating Polygon Version"));
      } finally {
        setIsVersionUpdating(false);
      }
    },
    [
      geometryPolygonUuid,
      invalidatePolygonMapTiles,
      onPolygonUpdated,
      onSaved,
      showStatusToast,
      refetchVersions,
      setPolygonGeometryEdit,
      setPreviewVersion,
      setSelectedPolyVersion,
      setShouldRefetchPolygonData,
      setStatusSelectedPolygon,
      t
    ]
  );

  const handleDownloadPolygon = useCallback(async () => {
    if (geometryPolygonUuid === "") {
      showStatusToast("error", t("Missing polygon information"));
      return;
    }

    showPolygonProgressToast(getDownloadingPolygonsProgressLabel(t, 1), POLYGON_TOAST_IDS.downloading);

    try {
      await downloadPolygonGeoJson(geometryPolygonUuid, polygon?.name ?? "polygon");
      if (resolvedSiteUuid !== "") {
        trackPolygonDownloaded({
          entityUuid: resolvedSiteUuid,
          polygonType: "standard",
          fileFormat: "geojson",
          polygonId: geometryPolygonUuid,
          polygonCount: 1
        });
      }
      onClose?.();
      completePolygonProgressToast(POLYGON_TOAST_IDS.downloading, toastLabels.downloadingPolygonsComplete);
    } catch (error) {
      closePolygonProgressToast(POLYGON_TOAST_IDS.downloading);
      showPolygonErrorToast(t("Error Downloading Polygon"));
    }
  }, [geometryPolygonUuid, onClose, polygon?.name, resolvedSiteUuid, showStatusToast, t, toastLabels]);

  const submitPolygonWithData = useCallback(
    async (targetPolygon: SitePolygonLightDto, comment: string): Promise<boolean> => {
      if (targetPolygon.uuid == null || targetPolygon.uuid === "") {
        showStatusToast("error", t("Missing polygon information"));
        return false;
      }

      if (targetPolygon.status === POLYGON_PENDING_APPROVAL || targetPolygon.status === POLYGON_APPROVED) {
        showStatusToast("error", t("This polygon has already been submitted"));
        return false;
      }

      const targetGeometryPolygonUuid = targetPolygon.polygonUuid ?? "";

      try {
        await bulkUpdateSitePolygonStatus([targetPolygon.uuid], POLYGON_PENDING_APPROVAL as PolygonStatus, comment);
        if (resolvedSiteUuid !== "" && targetGeometryPolygonUuid !== "") {
          trackPolygonStatusChanged({
            entityUuid: resolvedSiteUuid,
            polygonId: targetGeometryPolygonUuid,
            fromStatus: targetPolygon.status ?? "draft",
            toStatus: POLYGON_PENDING_APPROVAL
          });
        }
        pruneSitePolygonsCache();
        closeMapPopups();
        invalidatePolygonMapTiles();
        setIsUserDrawingEnabled(false);
        setPolygonGeometryEdit(undefined);
        setStatusSelectedPolygon(POLYGON_PENDING_APPROVAL);
        setShouldRefetchPolygonData(true);
        onClose?.();
        await waitForMapEditCleanup();
        await onSaved?.();
        return true;
      } catch (error) {
        closePolygonProgressToast(POLYGON_TOAST_IDS.submitting);
        showPolygonErrorToast(t("Error Submitting Polygon"));
        return false;
      }
    },
    [
      closeMapPopups,
      invalidatePolygonMapTiles,
      onClose,
      onSaved,
      resolvedSiteUuid,
      setIsUserDrawingEnabled,
      setPolygonGeometryEdit,
      setShouldRefetchPolygonData,
      setStatusSelectedPolygon,
      showStatusToast,
      t
    ]
  );

  const handleSubmitPolygon = useCallback(
    async (comment: string) => {
      if (polygon == null) {
        showStatusToast("error", t("Missing polygon information"));
        return;
      }

      showPolygonProgressToast(getSubmittingProgressLabel(t, 1), POLYGON_TOAST_IDS.submitting);

      const submitted = await runWithPolygonActionLock(() => submitPolygonWithData(polygon, comment));
      if (submitted) {
        completePolygonProgressToast(POLYGON_TOAST_IDS.submitting, toastLabels.submittingComplete);
        trackPolygonSubmitted({ polygonCount: 1 });
      } else {
        closePolygonProgressToast(POLYGON_TOAST_IDS.submitting);
      }
    },
    [polygon, showStatusToast, submitPolygonWithData, t, toastLabels.submittingComplete]
  );

  const handleSaveAndRunValidation = useCallback(async (): Promise<boolean> => {
    const previousGeometryPolygonUuid = geometryChanged && geometryPolygonUuid !== "" ? geometryPolygonUuid : undefined;
    // Saving can reset the validation even when the shape is unchanged, so read it first. A new shape starts unvalidated.
    const previousValidationStatus = geometryChanged ? undefined : polygon?.validationStatus;
    const savedPolygon = await savePolygonData({ closeOnSave: false });
    if (savedPolygon == null) {
      return false;
    }

    const geometryPolygonUuidForValidation = await resolveGeometryPolygonUuidAfterSave(
      savedPolygon,
      resolvedSiteUuid,
      previousGeometryPolygonUuid
    );

    if (geometryPolygonUuidForValidation == null || geometryPolygonUuidForValidation === "") {
      showPolygonErrorToast(t("Failed to Validate Polygon"));
      onClose?.();
      return false;
    }

    if (onRunValidationWithResultsModal != null) {
      try {
        await onRunValidationWithResultsModal([{ ...savedPolygon, polygonUuid: geometryPolygonUuidForValidation }], {
          validationAfterCriteriaClear: true,
          previousGeometryPolygonUuid,
          shapeEdited: previousGeometryPolygonUuid != null ? true : undefined,
          previousValidationStatus
        });
      } catch (error) {
        Log.error("Failed to run validation after saving polygon:", error);
        showPolygonErrorToast(t("Failed to Validate Polygon"));
        return false;
      }
    }

    onClose?.();
    return true;
  }, [
    geometryChanged,
    geometryPolygonUuid,
    onClose,
    onRunValidationWithResultsModal,
    polygon?.validationStatus,
    resolvedSiteUuid,
    savePolygonData,
    t
  ]);

  const handleDeletePolygon = useCallback(async () => {
    if (polygon?.uuid == null || polygon.uuid === "") {
      showStatusToast("error", t("Missing polygon information"));
      return;
    }

    const sitePolygonUuid = polygon.uuid;
    showPolygonProgressToast(getDeletingProgressLabel(t, 1), POLYGON_TOAST_IDS.deleting);
    try {
      await runWithPolygonActionLock(async () => {
        await deleteSitePolygon(sitePolygonUuid);
        pruneSitePolygonsCache();
        if (geometryPolygonUuid !== "") {
          prunePolygonValidationCache(geometryPolygonUuid);
          ApiSlice.pruneCache("geojsonExports", [geometryPolygonUuid]);
        }
        closeMapPopups();
        setIsUserDrawingEnabled(false);
        setPolygonGeometryEdit(undefined);
        invalidatePolygonMapTiles();
        setShouldRefetchPolygonData(true);
        onClose?.();
        await waitForMapEditCleanup();
        await onSaved?.();
      });
      completePolygonProgressToast(POLYGON_TOAST_IDS.deleting, toastLabels.deletingComplete);
    } catch (error) {
      closePolygonProgressToast(POLYGON_TOAST_IDS.deleting);
      showPolygonErrorToast(t("Error Deleting Polygon"));
      throw error;
    }
  }, [
    closeMapPopups,
    geometryPolygonUuid,
    invalidatePolygonMapTiles,
    onClose,
    onSaved,
    polygon?.uuid,
    setIsUserDrawingEnabled,
    setPolygonGeometryEdit,
    setShouldRefetchPolygonData,
    showStatusToast,
    t,
    toastLabels
  ]);

  useEffect(() => {
    onRegisterSave?.(savePolygonData);
  }, [onRegisterSave, savePolygonData]);

  useEffect(() => {
    onRegisterSaveAndRunValidation?.(handleSaveAndRunValidation);
  }, [handleSaveAndRunValidation, onRegisterSaveAndRunValidation]);

  useEffect(() => {
    onRegisterHasUnsavedChanges?.(checkHasUnsavedChanges);
  }, [checkHasUnsavedChanges, onRegisterHasUnsavedChanges]);

  useEffect(() => {
    onRegisterDelete(handleDeletePolygon);
  }, [handleDeletePolygon, onRegisterDelete]);

  useEffect(() => {
    onRegisterSubmit(handleSubmitPolygon);
  }, [handleSubmitPolygon, onRegisterSubmit]);

  useEffect(() => {
    onRegisterPolygonName?.(() => getPolygonNameForDisplay(polygonName, polygon));
  }, [onRegisterPolygonName, polygon, polygonName]);

  useEffect(() => {
    onRegisterPlantStartDate?.(() => hasPlantStartDateForDisplay(plantStartDate, polygon));
  }, [onRegisterPlantStartDate, plantStartDate, polygon]);

  useEffect(() => {
    onRegisterRequiredAttributes?.(() =>
      hasRequiredPolygonAttributes({ restorationPractice, targetLandUseSystem, treeDistribution })
    );
  }, [onRegisterRequiredAttributes, restorationPractice, targetLandUseSystem, treeDistribution]);

  const submissionCycleOptions = useMemo(
    () => SUBMISSION_CYCLE_OPTIONS.map(value => ({ value, label: SUBMISSION_CYCLE_LABELS[value] })),
    []
  );

  return (
    <Flex className="min-h-0 flex-1 flex-col gap-2">
      <Flex className="mr-[0.25rem] min-h-0 flex-1 flex-col gap-2 overflow-y-auto overflow-x-hidden py-5 px-2 pl-6 pr-7">
        <SubmissionValidationTags
          polygon={polygon}
          treatValidationAsNotStarted={hasUnsavedChangesInvalidatingValidation}
        />
        {stickyDisturbanceReportUuid != null && (
          <DisturbanceReportedBanner disturbanceReportUuid={stickyDisturbanceReportUuid} />
        )}
        <Accordion
          header={<AccordionHeader title={t("Details")} />}
          open={openAccordionSection === "details"}
          onOpenChange={handleAccordionOpenChange("details")}
        >
          <Flex className="mb-4 flex-1 flex-col gap-4">
            <TextInput
              label={t("Polygon Name")}
              name="polygonName"
              placeholder={t("Full Polygon Name")}
              value={polygonName}
              onChange={event => setPolygonName(event.target.value)}
              required
            />
            <DatePickerInput
              required
              showOptionalLabel={false}
              label={t("Plant Start Date")}
              value={plantStartDate}
              onValueChange={setPlantStartDate}
            />
            <SelectInput
              key={`restoration-practice-${sitePolygonUuid}-${(polygon?.practice ?? []).join("|")}`}
              items={restorationOptions}
              label={t("Restoration Practice")}
              defaultValue={polygon?.practice ?? []}
              onChange={setRestorationPractice}
              placeholder={t("Select...")}
              multiple
              required
            />
            <SelectInput
              items={targetOptions}
              label={t("Target Land Use")}
              value={targetLandUseSystem}
              onChange={value => setTargetLandUseSystem(value.slice(0, 1))}
              placeholder={t("Select...")}
              required
            />
            <SelectInput
              key={`tree-distribution-${sitePolygonUuid}-${(polygon?.distr ?? []).join("|")}`}
              items={treeOptions}
              label={t("Tree Distribution")}
              defaultValue={polygon?.distr ?? []}
              onChange={setTreeDistribution}
              placeholder={t("Select...")}
              multiple
              required
            />
            <TextInput
              label={t("Trees Planted")}
              name="treesPlanted"
              placeholder={t("Enter Trees Planted")}
              value={treesPlanted}
              onChange={event => setTreesPlanted(event.target.value.replace(/\D/g, ""))}
            />
            <InputWithUnits
              key={polygon?.uuid}
              label={t("Estimated Area")}
              onChange={function noRefCheck() {}}
              disabled
              defaultValue={formattedArea}
              defaultUnit="ha"
              units={[
                {
                  label: t("ha"),
                  value: "ha"
                }
              ]}
            />
            {(isAdmin || submissionCycle.length > 0) && (
              <SelectInput
                key={`submission-cycle-${sitePolygonUuid}-${polygon?.submissionCycle ?? ""}`}
                items={submissionCycleOptions}
                label={t("Submission Cycle")}
                defaultValue={normalizeSubmissionCycle(polygon?.submissionCycle)}
                onChange={value => setSubmissionCycle(value.slice(0, 1))}
                placeholder={t("Select...")}
                disabled={!isAdmin}
              />
            )}
          </Flex>
        </Accordion>
        {!isCreateMode && (
          <OptionalAttributesAccordion
            definitions={activeCustomAttributeDefinitions}
            values={customAttributes}
            onChange={handleCustomAttributeChange}
            open={openAccordionSection === "optional-attributes"}
            onOpenChange={handleAccordionOpenChange("optional-attributes")}
            instanceKey={sitePolygonUuid}
          />
        )}
        {isAnrEligible ? (
          <Accordion
            header={<AccordionHeader title={t("Monitoring Plots")} />}
            open={openAccordionSection === "monitoring-plots"}
            onOpenChange={handleAccordionOpenChange("monitoring-plots")}
            actions={
              <Flex gap={2}>
                {hasAnrPlotGeometry && (
                  <MultiActionButton
                    mainActionLabel={t("Download")}
                    mainActionOnClick={noop}
                    otherActions={[
                      {
                        label: t("Download as GeoJSON"),
                        value: "geojson",
                        onClick: () => void downloadMonitoringPlots("geojson")
                      },
                      {
                        label: t("Download as KML"),
                        value: "kml",
                        onClick: () => void downloadMonitoringPlots("kml")
                      },
                      {
                        label: t("Download as KMZ"),
                        value: "kmz",
                        onClick: () => void downloadMonitoringPlots("kmz")
                      }
                    ]}
                    size="small"
                    variant="secondary"
                    disabled={isAnrPlotsOperating}
                  />
                )}
                {hasAdminRole && (
                  <Button
                    leftIcon={hasAnrPlotGeometry ? <RefreshIcon /> : <UploadIcon />}
                    onClick={() => onRequestAnrUploadModal?.(hasAnrPlotGeometry ? "replace" : "upload")}
                    size="small"
                    variant="secondary"
                    disabled={isAnrPlotsOperating}
                  >
                    {hasAnrPlotGeometry ? t("Update") : t("Upload")}
                  </Button>
                )}
              </Flex>
            }
          >
            <Flex className="mb-4 flex-1 flex-col gap-4">
              {isAnrLoading ? (
                <Text>{t("Loading ANR monitoring plots...")}</Text>
              ) : hasAnrPlotGeometry ? (
                <>
                  <Switch
                    name="showPlotsOnMap"
                    checked={plotsVisible}
                    onChange={(_name, checked) => setPlotsVisible(checked)}
                  >
                    {t("Show Plots on Map")}
                  </Switch>
                  <Text>
                    {t(
                      "These monitoring plots mark the specific areas where tree counts are conducted to track natural regeneration over time."
                    )}
                  </Text>
                  {hasAdminRole && (
                    <Button
                      variant="negative"
                      disabled={isAnrPlotsOperating}
                      onClick={() => onRequestAnrDeleteModal?.()}
                    >
                      {t("Delete Plots")}
                    </Button>
                  )}
                </>
              ) : (
                <Text textStyle="400-bold" color="neutral.900">
                  {t("No monitoring plots yet.")}
                </Text>
              )}
            </Flex>
          </Accordion>
        ) : null}
        <Accordion
          header={t("Versions")}
          open={openAccordionSection === "versions"}
          onOpenChange={handleAccordionOpenChange("versions")}
        >
          <Table<PolygonVersionRow>
            paginationVariant="compact"
            columns={[
              {
                key: "name",
                label: t("Version Name"),
                cell: (row: PolygonVersionRow) => (
                  <Text title={row.versionName ?? row.name ?? t("Unnamed Polygon")} className="max-w-[10rem] truncate">
                    {row.versionName ?? row.name ?? t("Unnamed Polygon")}
                  </Text>
                )
              },
              {
                key: "createdAt",
                label: t("Date"),
                cell: (row: PolygonVersionRow) => (
                  <Text>{row.createdAt != null ? format(new Date(row.createdAt), "MM/dd/yyyy") : "-"}</Text>
                )
              },
              {
                key: "isActive",
                label: t("State"),
                cell: (row: PolygonVersionRow) => (
                  <MultiActionButton
                    mainActionLabel={row.isActive ? t("Active") : t("Inactive")}
                    mainActionOnClick={() => {
                      if (!row.isActive) {
                        void makeVersionActive(row);
                      }
                    }}
                    otherActions={[
                      {
                        label: t("Active"),
                        onClick: () => void makeVersionActive(row),
                        value: "active"
                      }
                    ]}
                    disabled={isVersionUpdating || row.isActive}
                    size="small"
                    variant="secondary"
                  />
                )
              }
            ]}
            data={versionRows}
          />
          {isLoadingVersions ? <LoadingTable text="Loading Versions" /> : null}
        </Accordion>
      </Flex>
      {!isCreateMode && (
        <>
          <Flex className="w-full justify-center pb-2">
            <FloatingActionToolbar
              className="bg-theme-neutral-200"
              items={[
                {
                  label: t("Delete"),
                  onClick: onRequestDeleteModal,
                  labelColor: "error.500",
                  disabled: isActionLocked
                },
                { label: t("Download"), onClick: () => void handleDownloadPolygon(), disabled: isActionLocked },
                isAdmin
                  ? isPolygonApprovable && onRequestApproveModal != null
                    ? {
                        // Approve is the main action; Request information is the alternative in the menu.
                        label: t("Approve"),
                        onClick: onRequestApproveModal,
                        disabled: isActionLocked,
                        otherActions: [
                          {
                            label: t("Request information"),
                            value: "request-information",
                            onClick: () => onRequestInformationModal?.()
                          }
                        ]
                      }
                    : {
                        // Approve isn't possible, so Request information is the only action; the tooltip says why.
                        label: t("Request information"),
                        onClick: () => onRequestInformationModal?.(),
                        disabled: isActionLocked || onRequestInformationModal == null,
                        infoTooltip: approveTooltip
                      }
                  : {
                      label: t("Submit"),
                      disabled: isActionLocked || !isPolygonSubmittable,
                      infoTooltip: !isPolygonSubmittable ? submitTooltip : undefined,
                      onClick: handleRequestSubmit
                    }
              ]}
            />
          </Flex>
        </>
      )}
    </Flex>
  );
};

export default PolygonEditContent;
