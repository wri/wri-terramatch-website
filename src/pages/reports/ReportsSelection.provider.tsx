import { useCallback } from "react";

import { createIndexSelection } from "@/hooks/createIndexSelection";
import { useReportsIndexAnalytics } from "@/hooks/useReportsIndexAnalytics";

import type { ReportIndexItem } from "./reportIndex.types";
import { isReportNothingToReportEligible, isReportSubmittable } from "./reportIndex.utils";

const reportSelection = createIndexSelection<ReportIndexItem>(report => `${report.type}:${report.id}`);

const ReportsSelectionProvider = reportSelection.Provider;

export const useReportsSelectionActions = () => {
  const { clearSelection, setItemSelected, setItemsSelected } = reportSelection.useSelectionActions();

  return { clearSelection, setReportSelected: setItemSelected, setVisibleReportsSelected: setItemsSelected };
};

export const useReportsSelectionState = () => {
  const { selectedItems, selectedCount, isSelected } = reportSelection.useSelectionState();

  return { selectedReports: selectedItems, selectedCount, isReportSelected: isSelected };
};

export const useReportsSelection = () => {
  const actions = useReportsSelectionActions();
  const state = useReportsSelectionState();
  return { ...actions, ...state };
};

const isBulkActionEligible = (report: ReportIndexItem) =>
  isReportSubmittable(report) || isReportNothingToReportEligible(report);

export const useReportTableSelection = <T extends ReportIndexItem>(reports: T[]) => {
  const { trackSelectionChanged } = useReportsIndexAnalytics();
  const trackUserSelection = useCallback(
    (selectedReports: ReportIndexItem[]) =>
      trackSelectionChanged({
        selectionCount: selectedReports.length,
        eligibleCount: selectedReports.filter(isBulkActionEligible).length
      }),
    [trackSelectionChanged]
  );
  const { selectedRows, isSelected, handleRowSelected, handleAllItemsSelected } = reportSelection.useTableSelection(
    reports,
    trackUserSelection
  );

  return { selectedRows, isReportSelected: isSelected, handleRowSelected, handleAllItemsSelected };
};

export default ReportsSelectionProvider;
