import { useT } from "@transifex/react";
import { useCallback, useEffect, useState } from "react";

import { useDelayedJobs } from "@/connections/DelayedJob";
import { triggerSiteValidation, useAllSiteValidations } from "@/connections/Validation";
import { useLoading } from "@/context/loaderAdmin.provider";
import { useMapAreaContext } from "@/context/mapArea.provider";
import { useNotificationContext } from "@/context/notification.provider";
import { useSitePolygonData } from "@/context/sitePolygon.provider";
import { getPolygonValidationResult, PolygonValidationResult } from "@/helpers/polygonValidation";
import { useValueChanged } from "@/hooks/useValueChanged";
import ApiSlice from "@/store/apiSlice";
import { OVERLAPPING_CRITERIA_ID } from "@/types/validation";
import { trackPolygonValidationRun } from "@/utils/polygonAnalytics";

interface UseSiteValidationProps {
  siteUuid?: string;
  setIsLoadingDelayedJob?: (isLoading: boolean) => void;
  setAlertTitle?: (value: string) => void;
}

const getWorstValidationResult = (results: PolygonValidationResult[]): PolygonValidationResult => {
  if (results.includes("fail")) return "fail";

  return results.includes("partial") ? "partial" : "pass";
};

export const useSiteValidation = ({ siteUuid, setIsLoadingDelayedJob, setAlertTitle }: UseSiteValidationProps) => {
  const [pendingSiteValidation, setPendingSiteValidation] = useState(false);
  const [clickedValidation, setClickedValidation] = useState(false);

  const context = useSitePolygonData();
  const sitePolygonData = context?.sitePolygonData;
  const { showLoader, hideLoader } = useLoading();
  const { setShouldRefetchValidation } = useMapAreaContext();
  const { openNotification } = useNotificationContext();
  const [, { delayedJobs }] = useDelayedJobs();
  const t = useT();

  const { allValidations: overlapValidations, fetchAllValidationPages: fetchOverlapValidations } =
    useAllSiteValidations(siteUuid ?? "", OVERLAPPING_CRITERIA_ID);
  const { fetchAllValidationPages: fetchAllSiteValidations } = useAllSiteValidations(siteUuid ?? "");

  const runSiteValidation = useCallback(async () => {
    if (!siteUuid) return;

    try {
      showLoader();
      await triggerSiteValidation(siteUuid);
      setPendingSiteValidation(true);
      setClickedValidation(false);
      hideLoader();
    } catch (error) {
      hideLoader();
      setIsLoadingDelayedJob?.(false);
      setClickedValidation(false);
      setPendingSiteValidation(false);
      openNotification("error", t("Please try again later."), t("Error! TerraMatch could not review polygons"));
    }
  }, [siteUuid, showLoader, hideLoader, setIsLoadingDelayedJob, openNotification, t]);

  // A finished job only says the run ended, so a pass also needs every check of every polygon to pass.
  // The run covers many polygons, so it has no single previous state and shape.
  const trackSiteValidationResult = useCallback(
    async (jobResult: "pass" | "fail", overlapValidationsRefresh: Promise<unknown>) => {
      if (siteUuid == null) return;

      let validationResult: PolygonValidationResult = jobResult;
      if (jobResult === "pass") {
        // Both reads clear the validations cache, so they must not overlap.
        await overlapValidationsRefresh;
        const validations = await fetchAllSiteValidations(true);
        // Without the validations there is no result to report.
        if (validations == null || validations.length === 0) return;
        validationResult = getWorstValidationResult(validations.map(getPolygonValidationResult));
      }

      trackPolygonValidationRun({ entityType: "site", entityUuid: siteUuid, polygonId: "bulk", validationResult });
    },
    [siteUuid, fetchAllSiteValidations]
  );

  const handleSiteValidationComplete = useCallback(
    (result: "pass" | "fail") => {
      if (!siteUuid) return;

      const overlapValidationsRefresh = fetchOverlapValidations(true);
      void trackSiteValidationResult(result, overlapValidationsRefresh);
      setShouldRefetchValidation(true);
      ApiSlice.pruneCache("sitePolygons");

      if (Array.isArray(sitePolygonData)) {
        const polygonUuids = sitePolygonData
          .map(polygon => polygon.polygonUuid)
          .filter((uuid): uuid is string => Boolean(uuid));
        if (polygonUuids.length > 0) {
          ApiSlice.pruneCache("validations", polygonUuids);
        }
      }

      openNotification(
        "success",
        t("Please update and re-run if any polygons fail."),
        t("Success! TerraMatch reviewed all polygons")
      );

      setIsLoadingDelayedJob?.(false);
      setPendingSiteValidation(false);
    },
    [
      siteUuid,
      fetchOverlapValidations,
      trackSiteValidationResult,
      setShouldRefetchValidation,
      sitePolygonData,
      openNotification,
      setIsLoadingDelayedJob,
      t
    ]
  );

  useEffect(() => {
    if (!(pendingSiteValidation && delayedJobs && delayedJobs.length > 0)) {
      return;
    }

    const completedValidationJob = delayedJobs.find(job => {
      const isCompleted = job.status === "succeeded" || job.status === "failed";
      const isPolygonValidation = job.name === "Polygon Validation";
      const matchesSite = job.payload?.data?.attributes?.siteUuid === siteUuid;

      return isCompleted && isPolygonValidation && matchesSite;
    });

    if (completedValidationJob) {
      handleSiteValidationComplete(completedValidationJob.status === "succeeded" ? "pass" : "fail");
    }
  }, [delayedJobs, pendingSiteValidation, handleSiteValidationComplete, siteUuid]);

  useValueChanged(sitePolygonData, () => {
    if (sitePolygonData && siteUuid != null && !pendingSiteValidation) {
      fetchOverlapValidations();
    }
  });

  useValueChanged(clickedValidation, () => {
    if (clickedValidation) {
      setIsLoadingDelayedJob?.(true);
      setAlertTitle?.("Check Polygons");
      runSiteValidation();
    }
  });

  return {
    overlapValidations,
    pendingSiteValidation,
    clickedValidation,
    setClickedValidation,
    runSiteValidation,
    handleSiteValidationComplete
  };
};
