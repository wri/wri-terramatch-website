import { Text } from "@chakra-ui/react";
import { useT } from "@transifex/react";
import { ComponentProps, FC, useCallback, useEffect, useMemo, useRef, useState } from "react";

import { useReportsIndexAnalytics } from "@/hooks/useReportsIndexAnalytics";
import ModalConfirmation from "@/redesignComponents/containers/Modal/ModalConfirmation";
import ModalSubmit from "@/redesignComponents/containers/Modal/ModalSubmit";

import type { ReportIndexItem } from "../reportIndex.types";
import {
  isNothingToReportAllowedFor,
  isReportNothingToReportEligible,
  isReportSubmittable
} from "../reportIndex.utils";
import { useReportsSelectionActions, useReportsSelectionState } from "../ReportsSelection.provider";
import { useReportEditHandler } from "../useReportEditHandler";
import { useReportsBulkActions } from "../useReportsBulkActions";
import ReportsBulkActionToolbar from "./ReportsBulkActionToolbar";

type ToolbarProps = ComponentProps<typeof ReportsBulkActionToolbar>;

const isBulkActionEligible = (report: ReportIndexItem) =>
  isReportSubmittable(report) || isReportNothingToReportEligible(report);

const SingleReportBulkActionToolbar: FC<
  Omit<ToolbarProps, "onEdit"> & { report: ReportIndexItem; indexHref?: string }
> = ({ report, indexHref, ...toolbarProps }) => {
  const { editReport, EditModals } = useReportEditHandler(report, indexHref);

  return (
    <>
      {EditModals}
      <ReportsBulkActionToolbar {...toolbarProps} onEdit={editReport} />
    </>
  );
};

const ReportsIndexBulkBar: FC<{ indexHref?: string }> = ({ indexHref }) => {
  const t = useT();
  const [isNothingToReportModalOpen, setIsNothingToReportModalOpen] = useState(false);
  const { selectedReports } = useReportsSelectionState();
  const { clearSelection } = useReportsSelectionActions();
  const { trackSelectionChanged } = useReportsIndexAnalytics();

  const trackedSelectionCountRef = useRef(selectedReports.length);
  useEffect(() => {
    if (trackedSelectionCountRef.current === selectedReports.length) return;

    trackedSelectionCountRef.current = selectedReports.length;
    trackSelectionChanged({
      selectionCount: selectedReports.length,
      eligibleCount: selectedReports.filter(isBulkActionEligible).length
    });
  }, [selectedReports, trackSelectionChanged]);

  const {
    isDownloading,
    isUpdating,
    canEdit,
    canSubmit,
    editDisabledTooltip,
    canMarkNothingToReport,
    submitDisabledTooltip,
    nothingToReportDisabledTooltip,
    handleDownload,
    handleNothingToReport,
    handleSubmit
  } = useReportsBulkActions({ selectedReports, clearSelection });

  const confirmNothingToReport = useCallback(() => {
    setIsNothingToReportModalOpen(false);
    void handleNothingToReport();
  }, [handleNothingToReport]);

  const nothingToReportItems = useMemo(
    () => selectedReports.map(({ id, name }) => ({ id, label: name ?? "-" })),
    [selectedReports]
  );
  const nothingToReportTitle = t("Submit as Nothing to Report?");
  const singleReport = {
    title: nothingToReportTitle,
    description: t(
      "You’re confirming there were no activities at the selected site / nursery during this reporting period. Your report will be submitted for review and closed for editing."
    )
  };

  const toolbarProps: Omit<ToolbarProps, "onEdit"> = {
    visible: selectedReports.length > 0,
    itemCount: selectedReports.length,
    canEdit,
    editDisabledTooltip,
    isDownloading,
    showNothingToReport: isNothingToReportAllowedFor(selectedReports),
    nothingToReportDisabled: !canMarkNothingToReport,
    submitDisabled: !canSubmit,
    isUpdating,
    submitDisabledTooltip,
    nothingToReportDisabledTooltip,
    onCancel: clearSelection,
    onDownload: () => void handleDownload(),
    onNothingToReport: () => setIsNothingToReportModalOpen(true),
    onSubmit: () => void handleSubmit()
  };

  return (
    <>
      {selectedReports.length === 1 ? (
        <SingleReportBulkActionToolbar {...toolbarProps} report={selectedReports[0]} indexHref={indexHref} />
      ) : (
        <ReportsBulkActionToolbar {...toolbarProps} />
      )}
      {selectedReports.length > 1 ? (
        <ModalSubmit
          open={isNothingToReportModalOpen}
          onOpenChange={setIsNothingToReportModalOpen}
          items={nothingToReportItems}
          singular={singleReport}
          plural={{
            title: nothingToReportTitle,
            description: t(
              "You’re confirming there were no activities at the following sites and nurseries during this reporting period:"
            )
          }}
          footnote={
            <Text textStyle="400" color="neutral.900" className="mt-3">
              {t("Your reports will be submitted for review and closed for editing.")}
            </Text>
          }
          confirmLabel={t("Confirm")}
          isLoading={isUpdating}
          onConfirm={confirmNothingToReport}
        />
      ) : (
        <ModalConfirmation
          open={isNothingToReportModalOpen}
          onOpenChange={setIsNothingToReportModalOpen}
          title={nothingToReportTitle}
          content={singleReport.description}
          confirmButton={{
            id: "confirm",
            children: t("Confirm"),
            disabled: !canMarkNothingToReport || isUpdating,
            onClick: confirmNothingToReport
          }}
        />
      )}
    </>
  );
};

export default ReportsIndexBulkBar;
