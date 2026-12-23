import { closeToast } from "@worldresources/wri-design-systems";
import { createElement } from "react";

import { InfoIcon, LoadingIcon } from "@/redesignComponents/foundations/Icons";
import { showToast } from "@/redesignComponents/status/Toast/showToast";

export const POLYGON_TOAST_PLACEMENT = "bottom" as const;
export const POLYGON_TOAST_DURATION_MS = 5000;
/** Progress toasts must persist until the async task finishes; design system defaults to 5s when omitted. */
export const POLYGON_PROGRESS_TOAST_DURATION_MS = Number.POSITIVE_INFINITY;

export const POLYGON_TOAST_IDS = {
  uploading: "polygon-uploading-toast",
  updating: "polygon-updating-toast",
  submitting: "polygon-submitting-toast",
  downloading: "polygon-downloading-toast",
  downloadingSamplePlots: "polygon-downloading-sample-plots-toast",
  savingChanges: "polygon-saving-changes-toast",
  fixingOverlaps: "polygon-fixing-overlaps-toast",
  deleting: "polygon-deleting-toast",
  validating: "polygon-validating-toast",
  approving: "polygon-approving-toast",
  requestingInformation: "polygon-requesting-information-toast"
} as const;

export type PolygonToastId = (typeof POLYGON_TOAST_IDS)[keyof typeof POLYGON_TOAST_IDS];

/** Background jobs can overlap, so each one gets its own toast id. */
export type PolygonBackgroundToastId = `${PolygonToastId}-${string}`;

export const showPolygonProgressToast = (
  label: string,
  id: PolygonToastId | PolygonBackgroundToastId,
  caption?: string
) =>
  showToast({
    label,
    caption,
    id,
    type: "general",
    placement: POLYGON_TOAST_PLACEMENT,
    duration: POLYGON_PROGRESS_TOAST_DURATION_MS,
    icon: createElement(LoadingIcon, {
      boxSize: 7,
      color: "primary.700",
      animation: "spin 1s linear infinite"
    })
  });

export const showPolygonBackgroundJobToast = (
  label: string,
  id: PolygonToastId | PolygonBackgroundToastId,
  caption: string
) =>
  showToast({
    label,
    caption,
    id,
    type: "general",
    placement: POLYGON_TOAST_PLACEMENT,
    duration: POLYGON_PROGRESS_TOAST_DURATION_MS,
    icon: createElement(InfoIcon, { boxSize: 5, color: "neutral.800" })
  });

export const closePolygonProgressToast = (id: PolygonToastId | PolygonBackgroundToastId) => closeToast(id);

export const completePolygonProgressToast = (
  id: PolygonToastId | PolygonBackgroundToastId,
  label: string,
  caption?: string
) =>
  showToast({
    id,
    label,
    caption,
    type: "success",
    placement: POLYGON_TOAST_PLACEMENT,
    duration: POLYGON_TOAST_DURATION_MS
  });

export const showPolygonCompleteToast = (label: string) =>
  showToast({
    label,
    type: "success",
    placement: POLYGON_TOAST_PLACEMENT,
    duration: POLYGON_TOAST_DURATION_MS
  });

export const showPolygonErrorToast = (label: string) =>
  showToast({
    label,
    type: "error",
    placement: POLYGON_TOAST_PLACEMENT,
    duration: POLYGON_TOAST_DURATION_MS
  });

type TranslateFn = (key: string, params?: Record<string, unknown>) => string;

const polygonCountLabel = (count: number | undefined, singular: string, plural: string) =>
  count === 1 ? singular : plural;

export const getUploadingPolygonsProgressLabel = (t: TranslateFn, count: number) =>
  polygonCountLabel(count, t("Uploading Polygon"), t("Uploading Polygons"));

export const getSubmittingProgressLabel = (t: TranslateFn, count: number) =>
  polygonCountLabel(count, t("Submitting Polygon"), t("Submitting Polygons"));

export const getDownloadingPolygonsProgressLabel = (t: TranslateFn, count?: number) =>
  polygonCountLabel(count, t("Downloading Polygon"), t("Downloading Polygons"));

export const getUpdatingPolygonsProgressLabel = (t: TranslateFn, count: number) =>
  polygonCountLabel(count, t("Updating Polygon"), t("Updating Polygons"));

export const getDeletingProgressLabel = (t: TranslateFn, count: number) =>
  polygonCountLabel(count, t("Deleting Polygon"), t("Deleting Polygons"));

export const getApprovingProgressLabel = (t: TranslateFn, count: number) =>
  polygonCountLabel(count, t("Approving Polygon"), t("Approving Polygons"));

export const getRequestingInformationProgressLabel = (t: TranslateFn, count: number) =>
  polygonCountLabel(count, t("Requesting Information for Polygon"), t("Requesting Information for Polygons"));

export type PolygonOperationToastLabels = {
  uploadingPolygonsComplete: string;
  submittingComplete: string;
  savingChangesProgress: string;
  savingChangesComplete: string;
  downloadingPolygonsComplete: string;
  updatingPolygonsComplete: string;
  deletingComplete: string;
  fixingOverlapsComplete: string;
  downloadingSamplePlotsProgress: string;
  downloadingSamplePlotsComplete: string;
  validatingComplete: string;
};

export const getPolygonOperationToastLabels = (t: TranslateFn): PolygonOperationToastLabels => ({
  uploadingPolygonsComplete: t("Upload Complete"),
  submittingComplete: t("Submission Complete"),
  savingChangesProgress: t("Saving Changes"),
  savingChangesComplete: t("Changes Saved"),
  downloadingPolygonsComplete: t("Download Complete"),
  updatingPolygonsComplete: t("Update Complete"),
  deletingComplete: t("Deletion Complete"),
  fixingOverlapsComplete: t("Overlap Fix Complete"),
  downloadingSamplePlotsProgress: t("Downloading Sample Plots"),
  downloadingSamplePlotsComplete: t("Download Complete"),
  validatingComplete: t("Validation Complete")
});

export type PolygonBackgroundJob =
  | "downloading"
  | "deleting"
  | "approving"
  | "submitting"
  | "requestingInformation"
  | "savingChanges"
  | "fixingOverlaps"
  | "validating";

export type PolygonBackgroundJobToastLabels = { label: string; caption: string };

export const getPolygonBackgroundJobCaption = (t: TranslateFn) =>
  t("This runs in the background. You can leave this page.");

export const getPolygonBackgroundJobToastLabels = (
  t: TranslateFn,
  job: PolygonBackgroundJob,
  polygonCount: number
): PolygonBackgroundJobToastLabels => {
  const count = polygonCount.toLocaleString();
  const caption = getPolygonBackgroundJobCaption(t);
  switch (job) {
    case "downloading":
      return {
        label: t("Downloading {count} polygons", { count }),
        caption: t("Export is in progress. Don't leave or refresh this page.")
      };
    case "deleting":
      return { label: t("Deleting {count} polygons", { count }), caption };
    case "approving":
      return { label: t("Approving {count} polygons", { count }), caption };
    case "submitting":
      return { label: t("Submitting {count} polygons", { count }), caption };
    case "requestingInformation":
      return { label: t("Requesting information for {count} polygons", { count }), caption };
    case "savingChanges":
      return { label: t("Saving changes to {count} polygons", { count }), caption };
    case "fixingOverlaps":
      return { label: getFixingOverlapsJobLabel(t, polygonCount), caption };
    case "validating":
      return { label: getValidatingJobLabel(t, polygonCount), caption };
  }
};

export const getValidatingJobLabel = (t: TranslateFn, count: number) =>
  polygonCountLabel(
    count,
    t("Validating 1 polygon"),
    t("Validating {count} polygons", { count: count.toLocaleString() })
  );

export const getFixingOverlapsJobLabel = (t: TranslateFn, count: number) =>
  polygonCountLabel(
    count,
    t("Fixing overlaps in 1 polygon"),
    t("Fixing overlaps in {count} polygons", { count: count.toLocaleString() })
  );
