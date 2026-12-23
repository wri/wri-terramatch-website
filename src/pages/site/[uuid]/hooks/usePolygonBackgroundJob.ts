import { useT } from "@transifex/react";
import { uniqueId } from "lodash";
import { useCallback } from "react";

import { startPolygonJob } from "@/context/polygonActionLock.store";
import { getAppRouter } from "@/router/appRouter";
import Log from "@/utils/log";

import {
  type PolygonBackgroundJob,
  type PolygonBackgroundToastId,
  closePolygonProgressToast,
  completePolygonProgressToast,
  getPolygonBackgroundJobToastLabels,
  POLYGON_TOAST_IDS,
  showPolygonBackgroundJobToast,
  showPolygonErrorToast
} from "../utils/polygonOperationToasts";

/** Must match BULK_ASYNC_THRESHOLD in research-service `site-polygon-bulk.processor.ts`. */
export const POLYGON_BACKGROUND_JOB_THRESHOLD = 50;

export const isPolygonBackgroundJob = (polygonCount: number) => polygonCount > POLYGON_BACKGROUND_JOB_THRESHOLD;

export type RunPolygonBackgroundJobParams<Result> = {
  job: PolygonBackgroundJob;
  polygonCount: number;
  completeLabel: string;
  completeCaption?: (result: Result) => string | undefined;
  errorLabel: string;
  /** The v3 fetcher polls a delayed job response, so this resolves when the BE job finishes. */
  run: () => Promise<Result>;
};

export const usePolygonBackgroundJob = () => {
  const t = useT();

  return useCallback(
    async <Result>({
      job,
      polygonCount,
      completeLabel,
      completeCaption,
      errorLabel,
      run
    }: RunPolygonBackgroundJobParams<Result>) => {
      const toastId: PolygonBackgroundToastId = `${POLYGON_TOAST_IDS[job]}-${uniqueId()}`;
      const startPathname = window.location.pathname;
      const { label, caption } = getPolygonBackgroundJobToastLabels(t, job, polygonCount);
      const endJob = startPolygonJob({ tableLabel: label });
      const closeOnPageLeave = ({ location }: { location: { pathname: string } }) => {
        if (location.pathname === startPathname) return;
        closePolygonProgressToast(toastId);
        endJob();
      };

      showPolygonBackgroundJobToast(label, toastId, caption);
      const unsubscribe = getAppRouter().subscribe(closeOnPageLeave);
      try {
        const result = await run();
        completePolygonProgressToast(toastId, completeLabel, completeCaption?.(result));
      } catch (error) {
        Log.error(`Polygon background job failed: ${job}`, error);
        closePolygonProgressToast(toastId);
        showPolygonErrorToast(errorLabel);
      } finally {
        endJob();
        unsubscribe();
      }
    },
    [t]
  );
};
