import { useCallback, useMemo } from "react";

import type { SortColumn } from "@/redesignComponents/dataDisplay/Table/tableUtils";
import { ReportEntityType } from "@/utils/analytics/reportAnalytics";
import {
  IndexBulkActionType,
  IndexPeriodStatus,
  IndexRowActionType,
  trackAddDisturbanceReportClicked,
  trackAttentionCountDisplayed,
  trackIndexBulkActionSubmitted,
  trackIndexFiltersChanged,
  trackIndexRowActionClicked,
  trackIndexSelectionChanged,
  trackIndexSortApplied,
  trackReportsIndexAccordionExpanded,
  trackReportsIndexReportOpened
} from "@/utils/analytics/reportsIndexAnalytics";

export const useReportsIndexAnalytics = () => {
  const trackFiltersChanged = useCallback((params: Parameters<typeof trackIndexFiltersChanged>[0]) => {
    trackIndexFiltersChanged(params);
  }, []);

  const trackSortApplied = useCallback(({ key, order }: SortColumn) => {
    // An empty order means the sort was removed, which is not a sort choice.
    if (order === "") return;
    trackIndexSortApplied({ columnKey: key, direction: order === "desc" ? "desc" : "asc" });
  }, []);

  const trackRowActionClicked = useCallback(
    (params: { actionType: IndexRowActionType; entityType: ReportEntityType; entityId: string; status: string }) => {
      trackIndexRowActionClicked(params);
    },
    []
  );

  const trackSelectionChanged = useCallback((params: { selectionCount: number; eligibleCount: number }) => {
    trackIndexSelectionChanged(params);
  }, []);

  const trackBulkActionSubmitted = useCallback(
    (params: { actionType: IndexBulkActionType; selectedCount: number; eligibleCount: number }) => {
      trackIndexBulkActionSubmitted(params);
    },
    []
  );

  const trackReportOpened = useCallback((params: { entityType: ReportEntityType; entityId: string }) => {
    trackReportsIndexReportOpened(params);
  }, []);

  const trackAccordionExpanded = useCallback((params: { entityType: ReportEntityType; entityId: string }) => {
    trackReportsIndexAccordionExpanded(params);
  }, []);

  const trackAttentionDisplayed = useCallback((params: { attentionCount: number; periodStatus: IndexPeriodStatus }) => {
    trackAttentionCountDisplayed(params);
  }, []);

  const trackDisturbanceReportClicked = useCallback(() => {
    trackAddDisturbanceReportClicked();
  }, []);

  return useMemo(
    () => ({
      trackFiltersChanged,
      trackSortApplied,
      trackRowActionClicked,
      trackSelectionChanged,
      trackBulkActionSubmitted,
      trackReportOpened,
      trackAccordionExpanded,
      trackAttentionDisplayed,
      trackDisturbanceReportClicked
    }),
    [
      trackAccordionExpanded,
      trackAttentionDisplayed,
      trackBulkActionSubmitted,
      trackDisturbanceReportClicked,
      trackFiltersChanged,
      trackReportOpened,
      trackRowActionClicked,
      trackSelectionChanged,
      trackSortApplied
    ]
  );
};

export default useReportsIndexAnalytics;
