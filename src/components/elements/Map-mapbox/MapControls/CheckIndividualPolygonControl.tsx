import { useT } from "@transifex/react";
import { FC, useEffect, useMemo, useState } from "react";

import Tooltip from "@/components/elements/Tooltip/Tooltip";
import { clipSinglePolygon } from "@/connections/PolygonClipping";
import { useListPolygonVersions } from "@/connections/PolygonVersion";
import { createPolygonValidation, fetchPolygonValidation, usePolygonValidation } from "@/connections/Validation";
import { useEntityScope } from "@/context/entityScope.provider";
import { useLoading } from "@/context/loaderAdmin.provider";
import { useMapAreaContext } from "@/context/mapArea.provider";
import { useNotificationContext } from "@/context/notification.provider";
import { useSitePolygonData } from "@/context/sitePolygon.provider";
import {
  getPolygonValidationResult,
  isValidationPollingResolved,
  parseV3ValidationData,
  PolygonValidationResult
} from "@/helpers/polygonValidation";
import { useValidationResultsLabels } from "@/hooks/translation/useValidationResultsLabels";
import { usePolygonClippingCompletion } from "@/hooks/usePolygonClippingCompletion";
import { useValueChanged } from "@/hooks/useValueChanged";
import ApiSlice from "@/store/apiSlice";
import { OVERLAPPING_CRITERIA_ID } from "@/types/validation";
import { getPolygonAnalyticsContext, trackPolygonEvent } from "@/utils/ga4";
import Log from "@/utils/log";
import {
  PreviousValidationResult,
  toPreviousValidationResult,
  trackPolygonRunValidationClicked,
  trackPolygonValidationRun
} from "@/utils/polygonAnalytics";
import { checkPolygonFixability, PolygonFixabilityResult } from "@/utils/polygonFixValidation";

import Button from "../../Button/Button";

const VALIDATION_RESULT_MAX_ATTEMPTS = 20;
const VALIDATION_RESULT_RETRY_DELAY_MS = 1500;

type CheckIndividualPolygonControlProps = {
  viewRequestSupport: boolean;
};

const CheckIndividualPolygonControl: FC<CheckIndividualPolygonControlProps> = ({ viewRequestSupport }) => {
  const [clickedValidation, setClickedValidation] = useState(false);
  const [canBeFixed, setCanBeFixed] = useState(false);
  const [fixabilityResult, setFixabilityResult] = useState<PolygonFixabilityResult | null>(null);
  const [pendingClipping, setPendingClipping] = useState(false);
  const {
    editPolygon,
    setEditPolygon,
    setShouldRefetchValidation,
    setShouldRefetchPolygonData,
    setShouldRefetchPolygonVersions,
    hasOverlaps
  } = useMapAreaContext();
  const t = useT();
  const validationResultsLabels = useValidationResultsLabels();
  const { showLoader, hideLoader } = useLoading();
  const { openNotification } = useNotificationContext();

  const v3ValidationData = usePolygonValidation({
    polygonUuid: editPolygon?.uuid || ""
  });

  const connectionProps = useMemo(
    () => ({
      uuid: editPolygon?.primaryUuid ?? undefined,
      enabled: editPolygon?.primaryUuid != null
    }),
    [editPolygon?.primaryUuid]
  );

  const [, { data: polygonVersionsData, refetch: refetchPolygonVersionsHook }] =
    useListPolygonVersions(connectionProps);

  const { entityType: entityTypeFromScope, entityUuid: entityUuidFromScope } = useEntityScope();

  const sitePolygonData = useSitePolygonData()?.sitePolygonData;

  // Read before the run, which changes the status. Unknown when the polygon is not in the loaded site data.
  const getPreviousValidationResult = (polygonUuid: string): PreviousValidationResult | undefined => {
    const sitePolygon = sitePolygonData?.find(item => item.polygonUuid === polygonUuid);
    return sitePolygon == null ? undefined : toPreviousValidationResult(sitePolygon.validationStatus);
  };

  const trackValidationRun = (
    polygonUuid: string | undefined,
    validationResult: PolygonValidationResult,
    previousValidationResult?: PreviousValidationResult
  ) => {
    trackPolygonValidationRun({
      entityType: entityTypeFromScope,
      entityUuid: entityUuidFromScope,
      polygonId: polygonUuid,
      validationResult,
      previousValidationResult
    });
  };

  // The run is a background job, so the result is only known once a validation newer than the run is available.
  const trackValidationRunResult = async (
    polygonUuid: string,
    startedAtMs: number,
    previousValidationResult: PreviousValidationResult | undefined
  ) => {
    try {
      for (let attempt = 0; attempt < VALIDATION_RESULT_MAX_ATTEMPTS; attempt++) {
        ApiSlice.pruneCache("validations", [polygonUuid]);
        const validation = await fetchPolygonValidation(polygonUuid);
        if (validation != null && isValidationPollingResolved(validation, { startedAtMs })) {
          trackValidationRun(polygonUuid, getPolygonValidationResult(validation), previousValidationResult);
          return;
        }
        await new Promise(resolve => window.setTimeout(resolve, VALIDATION_RESULT_RETRY_DELAY_MS));
      }
    } catch (error) {
      Log.error("Failed to read the polygon validation result for analytics:", error);
    }
  };

  const runPolygonValidation = async () => {
    try {
      showLoader();
      const polygonUuid = editPolygon?.uuid ?? "";
      const previousValidationResult = getPreviousValidationResult(polygonUuid);
      const startedAtMs = Date.now();
      await createPolygonValidation({
        polygonUuids: [polygonUuid]
      });

      setShouldRefetchValidation(true);
      setClickedValidation(false);
      ApiSlice.pruneCache("validations");

      hideLoader();
      openNotification(
        "success",
        t("Success! TerraMatch reviewed the polygon"),
        t("Please update and re-run if validations fail.")
      );
      void trackValidationRunResult(polygonUuid, startedAtMs, previousValidationResult);
    } catch (error) {
      hideLoader();
      setClickedValidation(false);
      openNotification("error", t("Please try again later."), t("Error! TerraMatch could not review polygons"));
      trackValidationRun(editPolygon?.uuid, "fail");
    }
  };

  usePolygonClippingCompletion({
    pendingClipping,
    setPendingClipping,
    onSuccess: async completedClippingJob => {
      const clippedData = completedClippingJob.payload?.data;

      let polygonNames = "";

      if (Array.isArray(clippedData) && clippedData.length > 0) {
        polygonNames = clippedData
          .map((item: any) => item.attributes?.polyName)
          .filter(Boolean)
          .join(", ");
      } else if (clippedData && typeof clippedData === "object" && clippedData.attributes?.polyName) {
        polygonNames = clippedData.attributes.polyName;
      }

      if (polygonNames) {
        openNotification("success", t("Success! The following polygons have been fixed:"), polygonNames);
      } else {
        openNotification("warning", t("No polygon have been fixed"), t("Please run 'Check Polygons' again."));
      }

      setShouldRefetchPolygonData(true);
      setShouldRefetchValidation(true);
      setShouldRefetchPolygonVersions(true);

      ApiSlice.pruneCache("validations");
      ApiSlice.pruneIndex("sitePolygons", "");

      await refetchPolygonVersionsHook();

      const polygonActive = polygonVersionsData?.find(item => item.isActive);

      setEditPolygon({
        isOpen: true,
        uuid: polygonActive?.polygonUuid as string,
        primaryUuid: polygonActive?.primaryUuid!
      });
      hideLoader();
    },
    onFailure: () => {
      openNotification("error", t("Error! Could not fix polygons"), t("Please try again later."));
      hideLoader();
    }
  });

  useValueChanged(clickedValidation, () => {
    if (clickedValidation) {
      runPolygonValidation();
    }
  });

  useEffect(() => {
    if (v3ValidationData?.criteriaList && v3ValidationData.criteriaList.length > 0) {
      const processedMenu = parseV3ValidationData(v3ValidationData, validationResultsLabels);

      const hasOverlapsInData = processedMenu.some(item => Number(item.id) === OVERLAPPING_CRITERIA_ID && !item.status);

      if (hasOverlapsInData) {
        const overlapCriteria = processedMenu.find(item => Number(item.id) === OVERLAPPING_CRITERIA_ID && !item.status);

        if (overlapCriteria && overlapCriteria.extra_info && Array.isArray(overlapCriteria.extra_info)) {
          const result = checkPolygonFixability(overlapCriteria.extra_info);
          setFixabilityResult(result);
          setCanBeFixed(result.canBeFixed);
        } else {
          setFixabilityResult(null);
          setCanBeFixed(false);
        }
      } else {
        setFixabilityResult(null);
        setCanBeFixed(false);
      }
    } else {
      setFixabilityResult(null);
      setCanBeFixed(false);
    }
  }, [v3ValidationData, validationResultsLabels]);

  return (
    <div className="flex gap-2">
      {viewRequestSupport && (
        <Button
          variant="text"
          className="text-10-bold flex w-full justify-center whitespace-nowrap rounded-lg border border-white bg-white p-2 text-black hover:border-black"
          onClick={() => setClickedValidation(true)}
        >
          {t("Request Support")}
        </Button>
      )}
      <Button
        variant="text"
        className="text-10-bold flex w-full justify-center whitespace-nowrap rounded-lg border border-tertiary-600 bg-tertiary-600 p-2 text-white hover:border-white"
        onClick={() => {
          const polygonUuid = editPolygon?.uuid ?? "";
          trackPolygonRunValidationClicked({
            entityUuid: entityUuidFromScope ?? "",
            polygonIds: polygonUuid !== "" ? [polygonUuid] : []
          });
          setClickedValidation(true);
        }}
      >
        {t("Check Polygon")}
      </Button>
      {hasOverlaps && (
        <Tooltip
          content={
            fixabilityResult != null
              ? fixabilityResult.canBeFixed
                ? t("✓ This polygon can be fixed automatically - meets all criteria (≤3.5% overlap, ≤0.1 ha area)")
                : `✗ Cannot be fixed: ${fixabilityResult.reasons.join(". ")}`
              : t("Checking fixability...")
          }
          placement="top"
          width="max-w-xs"
          colorBackground="black"
        >
          <div className="relative flex items-center">
            <Button
              variant="text"
              className="text-10-bold flex w-full justify-center whitespace-nowrap rounded-lg border border-white bg-white p-2 text-darkCustom-100 hover:border-black disabled:cursor-not-allowed disabled:opacity-60"
              onClick={() => {
                showLoader();
                trackPolygonEvent("polygon_overlap_fix_clicked", {
                  ...getPolygonAnalyticsContext({ entityType: entityTypeFromScope }),
                  entity_id: entityUuidFromScope,
                  polygon_id: editPolygon?.uuid
                });
                clipSinglePolygon(editPolygon.uuid);
                setPendingClipping(true);
              }}
              disabled={!canBeFixed}
            >
              {t("Fix Polygon")}
            </Button>
          </div>
        </Tooltip>
      )}
    </div>
  );
};

export default CheckIndividualPolygonControl;
