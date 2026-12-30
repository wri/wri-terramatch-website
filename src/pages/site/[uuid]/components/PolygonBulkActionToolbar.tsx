import { useT } from "@transifex/react";
import { memo, useEffect, useMemo } from "react";

import { usePolygonActionLocked } from "@/context/polygonActionLock.store";
import { usePolygonEditDrawer } from "@/context/polygonEditDrawer.provider";
import { useLayoutShell } from "@/redesignComponents/Layout/LayoutShell.provider";
import BulkActionToolbar from "@/redesignComponents/navigation/Toolbar/BulkActionToolbar";
import type { BulkToolbarAction, BulkToolbarItem } from "@/redesignComponents/navigation/Toolbar/ToolBar.type";
import ToolbarInfoTooltipContent from "@/redesignComponents/navigation/Toolbar/ToolbarInfoTooltipContent";
import {
  getSitePolygonsApproveTooltipIfNoneEligible,
  isSitePolygonApprovable,
  toReviewAvailabilityPolygon
} from "@/utils/sitePolygonReview";
import { getSitePolygonsSubmitTooltipIfNoneEligible } from "@/utils/sitePolygonSubmit";

import type { PolygonDownloadFormat } from "../hooks/useSitePolygonBulkActions";
import { PolygonTableRow } from "./PolygonTableRow";

export type PolygonBulkActionToolbarProps = {
  visible: boolean;
  itemCount: number;
  isBulkEditDrawerOpen?: boolean;
  isAdminReview?: boolean;
  isDownloading?: boolean;
  isValidating?: boolean;
  onCancel: () => void;
  onClearSelection?: () => void;
  onDelete: () => void;
  onDownload: (format: PolygonDownloadFormat) => void;
  onEdit: () => void;
  onSubmit: () => void;
  onFixOverlap?: () => void;
  onOpenApproveModal: () => void;
  onOpenRequestInformationModal: () => void;
  onRunValidation: () => void;
  isOverlapFixAction?: boolean;
  canAutoFixOverlap?: boolean;
  isSubmitDisabled?: boolean;
  polygons: PolygonTableRow[];
  approvableCount?: number;
};

// Download option label: the option name, with a lighter subtext on the line below.
const downloadOptionLabel = (title: string, subtext: string) => (
  <span className="flex flex-col whitespace-normal text-left">
    <span>{title}</span>
    <span className="text-theme-neutral-500">{subtext}</span>
  </span>
);

const PolygonBulkActionToolbar = memo(function PolygonBulkActionToolbar({
  visible,
  itemCount,
  isBulkEditDrawerOpen = false,
  isAdminReview = false,
  isDownloading = false,
  isValidating = false,
  onCancel,
  onClearSelection,
  onDelete,
  onDownload,
  onEdit,
  onSubmit,
  onFixOverlap,
  onOpenApproveModal,
  onOpenRequestInformationModal,
  polygons,
  onRunValidation,
  isOverlapFixAction = false,
  canAutoFixOverlap = false,
  isSubmitDisabled = false,
  approvableCount
}: PolygonBulkActionToolbarProps) {
  const { isOpen: isPolygonEditDrawerOpen } = usePolygonEditDrawer();
  const { setSidebarCollapseDisabled } = useLayoutShell();
  const isActionLocked = usePolygonActionLocked();
  const t = useT();
  const canFixOverlap = isOverlapFixAction && canAutoFixOverlap;

  const reviewPolygons = useMemo(() => polygons.map(toReviewAvailabilityPolygon), [polygons]);

  const submitDisabledTooltip = useMemo(
    () => (isAdminReview ? undefined : getSitePolygonsSubmitTooltipIfNoneEligible(reviewPolygons, t)),
    [isAdminReview, reviewPolygons, t]
  );
  const canSubmit = !isAdminReview && !isSubmitDisabled && submitDisabledTooltip == null;
  const isOverlapAutoFixUnavailable = isOverlapFixAction && !canAutoFixOverlap && !canSubmit;

  const isApproveDisabled = useMemo(
    () =>
      isAdminReview &&
      (approvableCount != null ? approvableCount === 0 : !reviewPolygons.some(isSitePolygonApprovable)),
    [approvableCount, isAdminReview, reviewPolygons]
  );

  const approveDisabledTooltip = useMemo(() => {
    if (!isAdminReview) return undefined;
    if (approvableCount != null) {
      return approvableCount === 0 ? t("None of the selected polygons can be approved.") : undefined;
    }
    return getSitePolygonsApproveTooltipIfNoneEligible(reviewPolygons, t);
  }, [approvableCount, isAdminReview, reviewPolygons, t]);

  const toolbarActions = useMemo<BulkToolbarItem[]>(
    () => [
      {
        id: "download",
        multiAction: {
          mainActionLabel: t("Download"),
          mainActionOnClick: () => {},
          disabled: isDownloading || isActionLocked,
          otherActions: [
            {
              label: downloadOptionLabel(
                t("Attributes (.csv)"),
                t("{count} selected with totals", { count: itemCount })
              ),
              value: "csv",
              onClick: () => onDownload("csv")
            },
            {
              label: downloadOptionLabel(t("Polygons (.geojson)"), t("Shapes and attributes")),
              value: "geojson",
              onClick: () => onDownload("geojson")
            }
          ]
        }
      },
      {
        id: "validate",
        children: t("Run Validation"),
        loading: isValidating,
        disabled: isValidating || isActionLocked,
        onClick: () => {
          onClearSelection?.();
          onRunValidation();
        }
      },
      {
        id: "edit",
        children: itemCount > 1 ? t("Edit Details") : t("Edit"),
        disabled: isActionLocked,
        onClick: onEdit
      }
    ],
    [isActionLocked, isDownloading, isValidating, itemCount, onClearSelection, onDownload, onEdit, onRunValidation, t]
  );

  const cancelAction = useMemo(
    () => ({
      children: t("Cancel"),
      disabled: isActionLocked,
      onClick: onCancel
    }),
    [isActionLocked, onCancel, t]
  );

  const deleteAction = useMemo<BulkToolbarAction>(
    () => ({
      id: "delete",
      tone: "danger",
      children: t("Delete"),
      disabled: isActionLocked,
      onClick: onDelete
    }),
    [isActionLocked, onDelete, t]
  );

  const primaryAction = useMemo(() => {
    if (isAdminReview) {
      return isApproveDisabled
        ? {
            // No selected polygon can be approved: Request information is the only action.
            children: t("Request information"),
            disabled: isActionLocked,
            onClick: onOpenRequestInformationModal
          }
        : {
            // At least one selected polygon can be approved: Approve is the main action.
            mainActionLabel: t("Approve"),
            mainActionOnClick: onOpenApproveModal,
            disabled: isActionLocked,
            otherActions: [
              {
                label: t("Request information"),
                value: "request-information",
                onClick: onOpenRequestInformationModal
              }
            ]
          };
    }

    if (canFixOverlap && canSubmit) {
      // Fixing the overlap is still the suggested action, but the polygons can be submitted without it.
      return {
        mainActionLabel: t("Fix Overlap"),
        mainActionOnClick: () => onFixOverlap?.(),
        disabled: isActionLocked,
        otherActions: [{ label: t("Submit"), value: "submit", onClick: onSubmit }]
      };
    }

    if (isOverlapFixAction && !canSubmit) {
      return { children: t("Fix Overlap"), disabled: isActionLocked || !canFixOverlap, onClick: onFixOverlap };
    }

    return { children: t("Submit"), disabled: isActionLocked || !canSubmit, onClick: onSubmit };
  }, [
    canFixOverlap,
    canSubmit,
    isActionLocked,
    isAdminReview,
    isApproveDisabled,
    isOverlapFixAction,
    onFixOverlap,
    onOpenApproveModal,
    onOpenRequestInformationModal,
    onSubmit,
    t
  ]);

  const overlapTooltip = useMemo(
    () =>
      isOverlapAutoFixUnavailable ? (
        <ToolbarInfoTooltipContent
          lines={[t("Auto-fix isn’t available for this selection."), t("Fix the overlap manually.")]}
        />
      ) : undefined,
    [isOverlapAutoFixUnavailable, t]
  );

  const adminApproveTooltip = useMemo(
    () =>
      isAdminReview && approveDisabledTooltip != null ? (
        <ToolbarInfoTooltipContent lines={[approveDisabledTooltip]} />
      ) : undefined,
    [isAdminReview, approveDisabledTooltip]
  );

  const shouldShowBulkActionToolbar = visible && !isPolygonEditDrawerOpen && !isBulkEditDrawerOpen;

  useEffect(() => {
    setSidebarCollapseDisabled(shouldShowBulkActionToolbar);
    return () => setSidebarCollapseDisabled(false);
  }, [setSidebarCollapseDisabled, shouldShowBulkActionToolbar]);

  if (!shouldShowBulkActionToolbar) return null;

  return (
    <BulkActionToolbar
      selectedCount={itemCount}
      cancelAction={cancelAction}
      deleteAction={deleteAction}
      actions={toolbarActions}
      primaryAction={primaryAction}
      infoTooltip={overlapTooltip ?? adminApproveTooltip ?? (canFixOverlap ? undefined : submitDisabledTooltip)}
    />
  );
});

export default PolygonBulkActionToolbar;
