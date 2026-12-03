import { useT } from "@transifex/react";
import { uniqueId } from "lodash";
import { useRouter } from "next/router";
import { useCallback } from "react";

import { startPolygonJob } from "@/context/polygonActionLock.store";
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

type RunPolygonBackgroundJobParams = {
  job: PolygonBackgroundJob;
  polygonCount: number;
  completeLabel: string;
  errorLabel: string;
  /** The v3 fetcher polls a delayed job response, so this resolves when the BE job finishes. */
  run: () => Promise<unknown>;
};

const getPathname = (url: string) => new URL(url, window.location.origin).pathname;

export const usePolygonBackgroundJob = () => {
  const t = useT();
  const { events } = useRouter();

  return useCallback(
    async ({ job, polygonCount, completeLabel, errorLabel, run }: RunPolygonBackgroundJobParams) => {
      const toastId: PolygonBackgroundToastId = `${POLYGON_TOAST_IDS[job]}-${uniqueId()}`;
      const startPathname = window.location.pathname;
      const { label, caption } = getPolygonBackgroundJobToastLabels(t, job, polygonCount);
      const endJob = startPolygonJob({ tableLabel: label });
      const closeOnPageLeave = (url: string) => {
        if (getPathname(url) === startPathname) return;
        closePolygonProgressToast(toastId);
        endJob();
      };

      showPolygonBackgroundJobToast(label, toastId, caption);
      events.on("routeChangeStart", closeOnPageLeave);
      try {
        await run();
        completePolygonProgressToast(toastId, completeLabel);
      } catch (error) {
        Log.error(`Polygon background job failed: ${job}`, error);
        closePolygonProgressToast(toastId);
        showPolygonErrorToast(errorLabel);
      } finally {
        endJob();
        events.off("routeChangeStart", closeOnPageLeave);
      }
    },
    [events, t]
  );
};
