import { Flex, Grid } from "@chakra-ui/react";
import { useT } from "@transifex/react";
import type { FC } from "react";
import { useCallback, useMemo } from "react";

import { downloadPolygonGeoJson, formatFileName } from "@/components/elements/Map-mapbox/utils";
import { usePolygonActionLocked } from "@/context/polygonActionLock.store";
import {
  closePolygonProgressToast,
  completePolygonProgressToast,
  getDownloadingPolygonsProgressLabel,
  getPolygonOperationToastLabels,
  POLYGON_TOAST_IDS,
  showPolygonErrorToast,
  showPolygonProgressToast
} from "@/pages/site/[uuid]/utils/polygonOperationToasts";
import Button from "@/redesignComponents/actions/Buttons/Button/Button";
import MultiActionButton from "@/redesignComponents/actions/Buttons/MultiActionButton/MultiActionButton";
import Tooltip from "@/redesignComponents/actions/Tooltip/Tooltip";
import { DownloadIcon, EditIcon, InfoIcon } from "@/redesignComponents/foundations/Icons";
import { wrapToolbarInfoTooltipContent } from "@/redesignComponents/navigation/Toolbar/ToolbarInfoTooltipContent";

import type { TooltipType } from "../../Map.d";

type PopupFooterPolygonProps = {
  polygonUuid?: string;
  polygonName?: string;
  submitDisabled?: boolean;
  onSubmit?: () => Promise<void>;
  onEdit?: () => void;
  onClose?: () => void;
  onViewDetails?: () => void;
  viewDetailsDisabled?: boolean;
  submitDisabledTooltip?: string;
  tooltipType?: TooltipType;
  isAdminReview?: boolean;
  approveDisabled?: boolean;
  approveDisabledTooltip?: string;
  onApprove?: () => void;
  onRequestInformation?: () => void;
  onRunValidation?: () => void;
};

const PopupFooterPolygon: FC<PopupFooterPolygonProps> = ({
  polygonUuid,
  polygonName,
  submitDisabled = false,
  onSubmit,
  onEdit,
  onClose,
  onViewDetails,
  viewDetailsDisabled = false,
  submitDisabledTooltip,
  tooltipType,
  isAdminReview = false,
  approveDisabled = false,
  approveDisabledTooltip,
  onApprove,
  onRequestInformation,
  onRunValidation
}) => {
  const t = useT();
  const isActionLocked = usePolygonActionLocked();
  const toastLabels = useMemo(() => getPolygonOperationToastLabels(t), [t]);
  const canDownload = polygonUuid != null && polygonUuid !== "" && !isActionLocked;
  const canRunValidation = polygonUuid != null && polygonUuid !== "" && onRunValidation != null && !isActionLocked;
  // Admin review shows Approve as the main action only when the polygon can be approved;
  // otherwise Request information is the only action, with the approve-blocking reason in the info tooltip.
  const canApprove = !approveDisabled && onApprove != null;

  const handleDownload = useCallback(async () => {
    if (!canDownload) {
      return;
    }

    const filename = polygonName != null && polygonName !== "" ? formatFileName(polygonName) : "polygon";

    showPolygonProgressToast(getDownloadingPolygonsProgressLabel(t, 1), POLYGON_TOAST_IDS.downloading);

    try {
      await downloadPolygonGeoJson(polygonUuid, filename);
      completePolygonProgressToast(POLYGON_TOAST_IDS.downloading, toastLabels.downloadingPolygonsComplete);
    } catch {
      closePolygonProgressToast(POLYGON_TOAST_IDS.downloading);
      showPolygonErrorToast(t("Error Downloading Polygon"));
    }
  }, [canDownload, polygonName, polygonUuid, t, toastLabels]);

  const handleSubmit = useCallback(async () => {
    if (submitDisabled || isActionLocked || onSubmit == null) {
      return;
    }
    await onSubmit();
  }, [isActionLocked, onSubmit, submitDisabled]);

  if (tooltipType === "view") {
    return (
      <Grid templateColumns="repeat(2, 1fr)" gap={3} width="100%">
        <Button variant="secondary" size="small" onClick={onClose}>
          {t("Close")}
        </Button>
        <Button
          variant="primary"
          size="small"
          onClick={onViewDetails}
          disabled={viewDetailsDisabled || onViewDetails == null}
        >
          {t("View details")}
        </Button>
      </Grid>
    );
  }

  if (isAdminReview) {
    return (
      <Flex alignItems="center" gap={2} width="100%">
        <Button
          variant="secondary"
          size="small"
          onClick={onRunValidation}
          disabled={!canRunValidation}
          className="flex-auto"
        >
          {t("Run Validation")}
        </Button>
        <Button
          variant="secondary"
          size="small"
          leftIcon={<EditIcon />}
          onClick={onEdit}
          disabled={isActionLocked || onEdit == null}
          className="flex-auto"
        >
          {t("Edit")}
        </Button>
        <Flex alignItems="center" gap={1.5} flex="1 1 auto">
          {canApprove ? (
            <MultiActionButton
              mainActionLabel={t("Approve")}
              mainActionOnClick={() => onApprove?.()}
              disabled={isActionLocked}
              otherActions={[
                {
                  label: t("Request information"),
                  value: "request-information",
                  disabled: onRequestInformation == null,
                  onClick: () => onRequestInformation?.()
                }
              ]}
              variant="primary"
              size="small"
              isFullWidth
            />
          ) : (
            <Button
              variant="primary"
              size="small"
              onClick={onRequestInformation}
              disabled={isActionLocked || onRequestInformation == null}
              className="flex-auto"
            >
              {t("Request information")}
            </Button>
          )}
          {!canApprove && approveDisabledTooltip != null && (
            <Tooltip content={wrapToolbarInfoTooltipContent(approveDisabledTooltip)} position="top">
              <InfoIcon height="1rem" width="1rem" color="neutral.800" />
            </Tooltip>
          )}
        </Flex>
      </Flex>
    );
  }

  return (
    <Grid templateColumns="repeat(3, 1fr)" gap={3} width="100%">
      <Button
        variant="secondary"
        size="small"
        leftIcon={<DownloadIcon />}
        onClick={() => void handleDownload()}
        disabled={!canDownload}
      >
        {t("Download")}
      </Button>
      <Button variant="secondary" size="small" leftIcon={<EditIcon />} onClick={onEdit} disabled={isActionLocked}>
        {t("Edit")}
      </Button>
      <Flex alignItems="center" gap={1.5} minWidth={0}>
        <Button
          variant="primary"
          size="small"
          onClick={() => void handleSubmit()}
          disabled={submitDisabled || isActionLocked}
          className="min-w-0 flex-1"
        >
          {t("Submit")}
        </Button>
        {submitDisabled && submitDisabledTooltip != null && (
          <Tooltip content={wrapToolbarInfoTooltipContent(submitDisabledTooltip)} position="top">
            <InfoIcon height="1rem" width="1rem" color="neutral.800" />
          </Tooltip>
        )}
      </Flex>
    </Grid>
  );
};
export default PopupFooterPolygon;
