import type { NeedsActionChange } from "@/utils/analytics/needsActionTracking";
import {
  ACCORDION_CONTEXT_REPORT_DETAILS,
  ACCORDION_CONTEXT_REPORTING_PERIOD_GROUP,
  PAGE_CONTEXT_REPORT_OVERVIEW,
  PAGE_CONTEXT_REPORTS_INDEX,
  PageContext,
  REPORT_OPENED_ENTRY_POINT_INDEX_ROW_ACTION
} from "@/utils/analytics/pageContext";
import { ReportEntityType, trackReportAnalyticsEvent } from "@/utils/analytics/reportAnalytics";
import { getAnalyticsUserRole } from "@/utils/analytics/userRole";
import { FormAnalyticsEntity, Ga4EventParams, ReportsIndexEventName, trackReportsIndexEvent } from "@/utils/ga4";

type IndexSortField =
  | "change_request_status"
  | "date_of_disturbance"
  | "due_date"
  | "financial_year_start"
  | "intensity"
  | "latest_update"
  | "report_type"
  | "sites_affected"
  | "status";

/** Maps the sortable report table column keys to their GA4 `sort_field` value. */
const INDEX_SORT_FIELD_BY_COLUMN: Partial<Record<string, IndexSortField>> = {
  dateOfDisturbance: "date_of_disturbance",
  dueAt: "due_date",
  financialYearStart: "financial_year_start",
  intensity: "intensity",
  sitesAffected: "sites_affected",
  status: "status",
  type: "report_type",
  updateRequestStatus: "change_request_status",
  updatedAt: "latest_update"
};

export type IndexSearchScope = "profile_name" | "project";
export type IndexRowActionType = "edit" | "download" | "submit_for_approval" | "mark_nothing_to_report";
export type IndexBulkActionType = "submit_for_approval" | "mark_nothing_to_report";

export {
  ACCORDION_CONTEXT_REPORT_DETAILS,
  ACCORDION_CONTEXT_REPORTING_PERIOD_GROUP,
  PAGE_CONTEXT_REPORT_OVERVIEW,
  PAGE_CONTEXT_REPORTS_INDEX,
  REPORT_OPENED_ENTRY_POINT_INDEX_ROW_ACTION
};

const INDEX_FILTER_FIELDS = ["status", "change_request_status", "report_type", "due_date"] as const;

export type IndexFilterField = (typeof INDEX_FILTER_FIELDS)[number];
/** The value of each filter field, or "" when that filter is not active. */
export type IndexFilterValues = Record<IndexFilterField, string>;
export type IndexDateDimension = "disturbance_date" | "due_date";
export type IndexPeriodStatus = "open" | "overdue";

const trackReportsIndexAnalyticsEvent = (eventName: ReportsIndexEventName, params: Ga4EventParams): void => {
  trackReportsIndexEvent(eventName, {
    page_context: PAGE_CONTEXT_REPORTS_INDEX,
    ...params
  });
};

export const trackIndexFilterApplied = ({
  filterField,
  filterValue,
  isDefaultFilter,
  dateDimension,
  filterAction,
  activeFilterCount
}: {
  filterField: IndexFilterField;
  filterValue?: string;
  isDefaultFilter: boolean;
  dateDimension?: IndexDateDimension;
  filterAction: "applied" | "removed";
  activeFilterCount: number;
}): void => {
  trackReportsIndexAnalyticsEvent("index_filter_applied", {
    filter_field: filterField,
    filter_value: filterValue,
    is_default_filter: isDefaultFilter,
    date_dimension: dateDimension,
    filter_action: filterAction,
    active_filter_count: activeFilterCount
  });
};

const countActiveFilters = (values: IndexFilterValues): number =>
  INDEX_FILTER_FIELDS.filter(filterField => values[filterField] !== "").length;

/** A preset or Clear all replaces all individual field events for that interaction. */
export const trackIndexFiltersChanged = ({
  previous,
  next,
  dateDimension,
  clearedAll,
  needsAction
}: {
  previous: IndexFilterValues;
  next: IndexFilterValues;
  dateDimension: IndexDateDimension;
  clearedAll: boolean;
  needsAction?: NeedsActionChange;
}): void => {
  const activeFilterCount = countActiveFilters(next);

  if (clearedAll || needsAction != null) {
    if (clearedAll && countActiveFilters(previous) === 0) return;

    trackReportsIndexAnalyticsEvent("index_filter_applied", {
      filter_field: clearedAll ? "all" : "needs_action",
      filter_action: clearedAll ? "cleared_all" : needsAction,
      is_default_filter: false,
      active_filter_count: activeFilterCount
    });
    return;
  }

  for (const filterField of INDEX_FILTER_FIELDS) {
    const filterValue = next[filterField];
    if (filterValue === previous[filterField]) continue;

    const isActive = filterValue !== "";
    trackIndexFilterApplied({
      filterField,
      filterValue: isActive ? filterValue : undefined,
      isDefaultFilter: false,
      dateDimension: filterField === "due_date" && isActive ? dateDimension : undefined,
      filterAction: isActive ? "applied" : "removed",
      activeFilterCount
    });
    if (filterField === "status" || filterField === "change_request_status") return;
  }
};

export const trackIndexSortApplied = ({
  columnKey,
  direction
}: {
  columnKey: string;
  direction: "asc" | "desc";
}): void => {
  const sortField = INDEX_SORT_FIELD_BY_COLUMN[columnKey];
  if (sortField == null) return;

  trackReportsIndexAnalyticsEvent("index_sort_applied", {
    sort_field: sortField,
    sort_direction: direction
  });
};

export const trackIndexSearchUsed = ({
  searchScope,
  resultCount
}: {
  searchScope: IndexSearchScope;
  resultCount: number;
}): void => {
  trackReportsIndexAnalyticsEvent("index_search_used", {
    search_scope: searchScope,
    result_count: resultCount
  });
};

export const trackIndexRowActionClicked = ({
  actionType,
  entityType,
  entityId,
  status
}: {
  actionType: IndexRowActionType;
  entityType: ReportEntityType;
  entityId: string;
  status: string;
}): void => {
  trackReportsIndexAnalyticsEvent("index_row_action_clicked", {
    action_type: actionType,
    entity_type: entityType,
    entity_id: entityId,
    status
  });
};

export const trackIndexSelectionChanged = ({
  selectionCount,
  eligibleCount
}: {
  selectionCount: number;
  /** How many of the selected reports at least one bulk action (submit, nothing to report) applies to. */
  eligibleCount: number;
}): void => {
  trackReportsIndexAnalyticsEvent("index_selection_changed", {
    selection_count: selectionCount,
    has_mixed_eligibility: eligibleCount > 0 && eligibleCount < selectionCount
  });
};

export const trackIndexBulkActionSubmitted = ({
  actionType,
  selectedCount,
  eligibleCount
}: {
  actionType: IndexBulkActionType;
  selectedCount: number;
  eligibleCount: number;
}): void => {
  trackReportsIndexAnalyticsEvent("index_bulk_action_submitted", {
    action_type: actionType,
    selected_count: selectedCount,
    eligible_count: Math.min(eligibleCount, selectedCount)
  });
};

export const trackReportsIndexReportOpened = ({
  entityType,
  entityId,
  entity,
  userRole = getAnalyticsUserRole()
}: {
  entityType: ReportEntityType;
  entityId: string;
  entity?: FormAnalyticsEntity;
  userRole?: string;
}): void => {
  trackReportAnalyticsEvent("report_opened", {
    entity,
    entityType,
    entityId,
    userRole,
    page_context: PAGE_CONTEXT_REPORTS_INDEX,
    entry_point: REPORT_OPENED_ENTRY_POINT_INDEX_ROW_ACTION
  });
};

export const trackReportsIndexAccordionExpanded = ({
  entityType,
  entityId,
  accordionContext = ACCORDION_CONTEXT_REPORTING_PERIOD_GROUP
}: {
  entityType: ReportEntityType;
  entityId: string;
  accordionContext?: PageContext;
}): void => {
  trackReportAnalyticsEvent("accordion_expanded", {
    entityType,
    entityId,
    page_context: PAGE_CONTEXT_REPORTS_INDEX,
    accordion_context: accordionContext
  });
};

export const trackReportOverviewAccordionExpanded = ({
  entityType,
  entityId,
  accordionLabel,
  accordionContext = ACCORDION_CONTEXT_REPORT_DETAILS
}: {
  entityType: ReportEntityType;
  entityId: string;
  accordionLabel?: string;
  accordionContext?: PageContext;
}): void => {
  trackReportAnalyticsEvent("accordion_expanded", {
    entityType,
    entityId,
    page_context: PAGE_CONTEXT_REPORT_OVERVIEW,
    accordion_context: accordionContext,
    accordion_label: accordionLabel
  });
};

export const trackReportOverviewReportOpened = ({
  entityType,
  entityId,
  entity,
  userRole = getAnalyticsUserRole()
}: {
  entityType: ReportEntityType;
  entityId: string;
  entity?: FormAnalyticsEntity;
  userRole?: string;
}): void => {
  trackReportAnalyticsEvent("report_opened", {
    entity,
    entityType,
    entityId,
    userRole,
    page_context: PAGE_CONTEXT_REPORT_OVERVIEW
  });
};

export const trackAttentionCountDisplayed = ({
  attentionCount,
  periodStatus
}: {
  attentionCount: number;
  periodStatus: IndexPeriodStatus;
}): void => {
  trackReportsIndexAnalyticsEvent("attention_count_displayed", {
    attention_count: attentionCount,
    period_status: periodStatus
  });
};

export const trackAddDisturbanceReportClicked = (): void => {
  trackReportsIndexAnalyticsEvent("add_disturbance_report_clicked", {});
};
