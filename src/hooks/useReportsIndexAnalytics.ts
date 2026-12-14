import { useCallback, useEffect, useMemo, useRef } from "react";

import type { SortColumn } from "@/redesignComponents/dataDisplay/Table/tableUtils";
import { ReportEntityType } from "@/utils/analytics/reportAnalytics";
import {
  IndexBulkActionType,
  IndexDateDimension,
  IndexFilterValues,
  IndexPeriodStatus,
  IndexRowActionType,
  IndexSearchScope,
  trackAddDisturbanceReportClicked,
  trackAttentionCountDisplayed,
  trackIndexBulkActionSubmitted,
  trackIndexFiltersChanged,
  trackIndexRowActionClicked,
  trackIndexSearchUsed,
  trackIndexSelectionChanged,
  trackIndexSortApplied,
  trackReportsIndexAccordionExpanded,
  trackReportsIndexReportOpened
} from "@/utils/analytics/reportsIndexAnalytics";

// The search box reports every keystroke, so a search only counts once the user stops typing.
const SEARCH_TRACKING_DELAY_MS = 1000;

export const useReportsIndexAnalytics = () => {
  const trackFiltersChanged = useCallback(
    (params: {
      previous: IndexFilterValues;
      next: IndexFilterValues;
      dateDimension: IndexDateDimension;
      clearedAll: boolean;
    }) => {
      trackIndexFiltersChanged(params);
    },
    []
  );

  const trackSortApplied = useCallback(({ key, order }: SortColumn) => {
    // An empty order means the sort was removed, which is not a sort choice.
    if (order === "") return;
    trackIndexSortApplied({ columnKey: key, direction: order === "desc" ? "desc" : "asc" });
  }, []);

  const searchTimeoutRef = useRef<number | undefined>(undefined);
  const lastTrackedSearchRef = useRef("");
  useEffect(() => () => window.clearTimeout(searchTimeoutRef.current), []);

  const trackSearchQueryChanged = useCallback((query: string, searchScope: IndexSearchScope) => {
    window.clearTimeout(searchTimeoutRef.current);
    const trimmedQuery = query.trim();
    if (trimmedQuery === "") {
      lastTrackedSearchRef.current = "";
      return;
    }
    if (trimmedQuery === lastTrackedSearchRef.current) return;

    searchTimeoutRef.current = window.setTimeout(() => {
      lastTrackedSearchRef.current = trimmedQuery;
      trackIndexSearchUsed({ searchScope });
    }, SEARCH_TRACKING_DELAY_MS);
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
      trackSearchQueryChanged,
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
      trackSearchQueryChanged,
      trackSelectionChanged,
      trackSortApplied
    ]
  );
};

export default useReportsIndexAnalytics;
