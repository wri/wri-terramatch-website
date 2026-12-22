import { useCallback, useEffect, useRef, useState } from "react";

import { pruneBoundingBoxesCache } from "@/connections/BoundingBox";
import { fetchPolygonValidation } from "@/connections/Validation";
import { listDelayedJobs } from "@/generated/v3/jobService/jobServiceComponents";
import type { SitePolygonLightDto, ValidationDto } from "@/generated/v3/researchService/researchServiceSchemas";
import { isValidationPollingResolved } from "@/helpers/polygonValidation";
import { useLatestRef } from "@/hooks/useLatestRef";
import Log from "@/utils/log";
import { trackBulkActionCompleted, trackPolygonValidationResults } from "@/utils/polygonAnalytics";

import type { PolygonValidationJobsStartedCallback } from "../components/polygonEdit.types";
import { prunePolygonValidationCache } from "../components/polygonEditSave";
import { showPolygonErrorToast } from "../utils/polygonOperationToasts";
import { usePolygonsAnalyticsEntity } from "./usePolygonsAnalyticsEntity";

type TranslateFn = (key: string, params?: Record<string, unknown>) => string;

const NO_POLYGONS: SitePolygonLightDto[] = [];

export const useSitePolygonValidationState = () => {
  const [pendingValidationPolygonUuids, setPendingValidationPolygonUuids] = useState<string[]>([]);
  const [validationZoomPolygonUuids, setValidationZoomPolygonUuids] = useState<string[]>([]);
  const [skipNextSiteBboxZoomNonce, setSkipNextSiteBboxZoomNonce] = useState(0);
  const [supplementalValidations, setSupplementalValidations] = useState<ValidationDto[]>([]);

  const priorValidationStatusRef = useRef<Map<string, string | null | undefined>>(new Map());
  const validationShapeEditedRef = useRef<boolean | undefined>(undefined);
  const pendingValidationTrackBulkRef = useRef(true);
  const validationRunStartedAtRef = useRef(0);
  const validationAfterCriteriaClearRef = useRef(false);
  const pendingValidationKeyRef = useRef("");
  const validationPollingGenerationRef = useRef(0);

  const clearValidationPending = useCallback(() => {
    validationPollingGenerationRef.current += 1;
    setPendingValidationPolygonUuids([]);
    setValidationZoomPolygonUuids([]);
    validationRunStartedAtRef.current = 0;
    validationAfterCriteriaClearRef.current = false;
    pendingValidationKeyRef.current = "";
  }, []);

  const handleValidationUiCleared = useCallback((geometryPolygonUuids: string[]) => {
    if (geometryPolygonUuids.length === 0) {
      return;
    }

    const clearedUuidSet = new Set(geometryPolygonUuids);
    setSupplementalValidations(prev =>
      prev.filter(validation => validation.polygonUuid == null || !clearedUuidSet.has(validation.polygonUuid))
    );
    setPendingValidationPolygonUuids(prev => {
      const nextPendingValidationUuids = prev.filter(uuid => !clearedUuidSet.has(uuid));
      if (nextPendingValidationUuids.length !== prev.length) {
        validationPollingGenerationRef.current += 1;
      }
      return nextPendingValidationUuids;
    });
  }, []);

  const handleValidationJobsStarted = useCallback<PolygonValidationJobsStartedCallback>((polygons, options) => {
    const polygonUuids = polygons.map(polygon => polygon.polygonUuid);
    // A polygon whose earlier run is still pending has no known state before this run.
    const stillPendingUuids = new Set(pendingValidationKeyRef.current.split(","));
    priorValidationStatusRef.current = new Map(
      polygons.map(polygon => [
        polygon.polygonUuid,
        stillPendingUuids.has(polygon.polygonUuid)
          ? undefined
          : options?.previousValidationStatus ?? polygon.validationStatus
      ])
    );
    validationShapeEditedRef.current = options?.shapeEdited;
    pendingValidationTrackBulkRef.current = options?.trackBulkCompletion ?? true;
    validationAfterCriteriaClearRef.current = options?.validationAfterCriteriaClear === true;
    validationRunStartedAtRef.current = options?.startedAtMs ?? Date.now();

    const key = [...polygonUuids].sort().join(",");
    prunePolygonValidationCache(...polygonUuids);
    pendingValidationKeyRef.current = key;
    setSupplementalValidations(prev =>
      prev.filter(validation => validation.polygonUuid == null || !polygonUuids.includes(validation.polygonUuid))
    );
    setPendingValidationPolygonUuids(polygonUuids);
    void listDelayedJobs.fetch({});
  }, []);

  const handleValidationZoomConsumed = useCallback(() => {
    setValidationZoomPolygonUuids([]);
    setSkipNextSiteBboxZoomNonce(nonce => nonce + 1);
  }, []);

  return {
    pendingValidationPolygonUuids,
    validationZoomPolygonUuids,
    skipNextSiteBboxZoomNonce,
    supplementalValidations,
    setSupplementalValidations,
    setPendingValidationPolygonUuids,
    setValidationZoomPolygonUuids,
    priorValidationStatusRef,
    validationShapeEditedRef,
    pendingValidationTrackBulkRef,
    validationRunStartedAtRef,
    validationAfterCriteriaClearRef,
    pendingValidationKeyRef,
    validationPollingGenerationRef,
    clearValidationPending,
    handleValidationUiCleared,
    handleValidationJobsStarted,
    handleValidationZoomConsumed
  };
};

type UseSitePolygonValidationPollParams = {
  entityName: "sites" | "projects";
  entityUuid: string;
  /** Only needed on a project page, to send each polygon's site to analytics. */
  polygonsData?: SitePolygonLightDto[];
  pendingValidationPolygonUuids: string[];
  setPendingValidationPolygonUuids: (value: string[]) => void;
  setSupplementalValidations: React.Dispatch<React.SetStateAction<ValidationDto[]>>;
  setValidationZoomPolygonUuids: (value: string[]) => void;
  priorValidationStatusRef: React.MutableRefObject<Map<string, string | null | undefined>>;
  validationShapeEditedRef: React.MutableRefObject<boolean | undefined>;
  pendingValidationTrackBulkRef: React.MutableRefObject<boolean>;
  validationRunStartedAtRef: React.MutableRefObject<number>;
  validationAfterCriteriaClearRef: React.MutableRefObject<boolean>;
  pendingValidationKeyRef: React.MutableRefObject<string>;
  validationPollingGenerationRef: React.MutableRefObject<number>;
  clearValidationPending: () => void;
  refetchPolygons: () => Promise<void>;
  fetchPageValidations: (force?: boolean) => Promise<unknown>;
  fetchOverlapValidations: (force?: boolean) => Promise<unknown>;
  isEditPolygonOpen: boolean;
  showValidationResultsModalIfPending: () => void;
  cancelPendingValidationResultsModal: () => void;
  t: TranslateFn;
};

export const useSitePolygonValidationPoll = ({
  entityName,
  entityUuid,
  polygonsData = NO_POLYGONS,
  pendingValidationPolygonUuids,
  setPendingValidationPolygonUuids,
  setSupplementalValidations,
  setValidationZoomPolygonUuids,
  priorValidationStatusRef,
  validationShapeEditedRef,
  pendingValidationTrackBulkRef,
  validationRunStartedAtRef,
  validationAfterCriteriaClearRef,
  pendingValidationKeyRef,
  validationPollingGenerationRef,
  clearValidationPending,
  refetchPolygons,
  fetchPageValidations,
  fetchOverlapValidations,
  isEditPolygonOpen,
  showValidationResultsModalIfPending,
  cancelPendingValidationResultsModal,
  t
}: UseSitePolygonValidationPollParams) => {
  const pendingValidationResultsModalWhileDrawerOpenRef = useRef(false);
  // The polling effect can restart while a resolved run is still refetching, so each run is tracked only once.
  const trackedValidationRunKeyRef = useRef("");
  // A ref, so reloading the polygons doesn't restart the polling effect.
  const getAnalyticsEntityRef = useLatestRef(usePolygonsAnalyticsEntity(entityName, entityUuid, polygonsData));

  const openValidationResultsModalIfPending = useCallback(() => {
    if (isEditPolygonOpen) {
      pendingValidationResultsModalWhileDrawerOpenRef.current = true;
      return;
    }
    showValidationResultsModalIfPending();
  }, [isEditPolygonOpen, showValidationResultsModalIfPending]);

  useEffect(() => {
    if (isEditPolygonOpen || !pendingValidationResultsModalWhileDrawerOpenRef.current) {
      return;
    }
    pendingValidationResultsModalWhileDrawerOpenRef.current = false;
    showValidationResultsModalIfPending();
  }, [isEditPolygonOpen, showValidationResultsModalIfPending]);

  useEffect(() => {
    if (pendingValidationPolygonUuids.length === 0) {
      return;
    }

    let cancelled = false;
    const polygonUuids = pendingValidationPolygonUuids;
    const pollingGeneration = validationPollingGenerationRef.current;

    const resolveValidationForPolygons = async () => {
      try {
        for (let attempt = 0; attempt < 20 && !cancelled; attempt++) {
          if (validationPollingGenerationRef.current !== pollingGeneration) {
            return;
          }

          prunePolygonValidationCache(...polygonUuids);
          void listDelayedJobs.fetch({});
          const individualValidations = await Promise.all(polygonUuids.map(uuid => fetchPolygonValidation(uuid)));

          if (cancelled || validationPollingGenerationRef.current !== pollingGeneration) {
            return;
          }

          const allResolved = individualValidations.every(validation =>
            isValidationPollingResolved(validation, {
              startedAtMs: validationRunStartedAtRef.current,
              validationAfterCriteriaClear: validationAfterCriteriaClearRef.current
            })
          );

          if (allResolved) {
            const fetchedValidations = individualValidations.filter(
              (validation): validation is ValidationDto => validation != null
            );

            setSupplementalValidations(prev => {
              const byPolygonUuid = new Map(prev.map(validation => [validation.polygonUuid, validation]));
              fetchedValidations.forEach(validation => {
                byPolygonUuid.set(validation.polygonUuid, validation);
              });
              return Array.from(byPolygonUuid.values());
            });

            const runKey = `${validationRunStartedAtRef.current}:${polygonUuids.join(",")}`;
            if (trackedValidationRunKeyRef.current !== runKey) {
              trackedValidationRunKeyRef.current = runKey;

              fetchedValidations.forEach(validation => {
                const polygonUuid = validation.polygonUuid;
                if (polygonUuid == null || polygonUuid === "") {
                  return;
                }

                trackPolygonValidationResults({
                  ...getAnalyticsEntityRef.current([polygonUuid]),
                  polygonId: polygonUuid,
                  validation,
                  priorValidationStatus: priorValidationStatusRef.current.get(polygonUuid),
                  shapeEdited: validationShapeEditedRef.current
                });
              });

              if (pendingValidationTrackBulkRef.current) {
                trackBulkActionCompleted({
                  ...getAnalyticsEntityRef.current(polygonUuids),
                  actionType: "run_validation",
                  polygonCount: polygonUuids.length
                });
              }
            }

            await refetchPolygons();
            await Promise.all([fetchPageValidations(true), fetchOverlapValidations(true)]);
            pruneBoundingBoxesCache();
            setPendingValidationPolygonUuids([]);
            validationRunStartedAtRef.current = 0;
            validationAfterCriteriaClearRef.current = false;
            pendingValidationKeyRef.current = "";
            setValidationZoomPolygonUuids(polygonUuids);
            openValidationResultsModalIfPending();
            return;
          }

          await new Promise(resolve => window.setTimeout(resolve, 1500));
        }

        if (!cancelled && validationPollingGenerationRef.current === pollingGeneration) {
          cancelPendingValidationResultsModal();
          clearValidationPending();
          showPolygonErrorToast(t("Validation results are taking longer than expected. Please try again."));
        }
      } catch (error) {
        Log.error("Failed while polling polygon validation results:", error);
        if (!cancelled && validationPollingGenerationRef.current === pollingGeneration) {
          cancelPendingValidationResultsModal();
          clearValidationPending();
          showPolygonErrorToast(t("Failed to load validation results. Please try again."));
        }
      }
    };

    void resolveValidationForPolygons();

    return () => {
      cancelled = true;
    };
  }, [
    cancelPendingValidationResultsModal,
    clearValidationPending,
    fetchPageValidations,
    fetchOverlapValidations,
    pendingValidationPolygonUuids,
    pendingValidationKeyRef,
    pendingValidationTrackBulkRef,
    priorValidationStatusRef,
    validationShapeEditedRef,
    refetchPolygons,
    openValidationResultsModalIfPending,
    setPendingValidationPolygonUuids,
    setSupplementalValidations,
    setValidationZoomPolygonUuids,
    getAnalyticsEntityRef,
    t,
    validationAfterCriteriaClearRef,
    validationPollingGenerationRef,
    validationRunStartedAtRef
  ]);
};
