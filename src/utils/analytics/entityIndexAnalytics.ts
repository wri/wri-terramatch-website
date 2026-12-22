import type { SortColumn } from "@/redesignComponents/dataDisplay/Table/tableUtils";
import {
  MetricsCardFramework,
  MetricsCardScope,
  trackMetricsCardAnalyticsEvent
} from "@/utils/analytics/metricsCardAnalytics";
import type { NeedsActionChange } from "@/utils/analytics/needsActionTracking";
import { ACCORDION_CONTEXT_PROJECT_SUBGROUP, PageContext } from "@/utils/analytics/pageContext";
import { Ga4EventParams, ReportsIndexEventName, trackReportEvent, trackReportsIndexEvent } from "@/utils/ga4";

export type EntityIndexEntityType = "site" | "nursery";
export type EntityIndexRowActionType = "edit" | "open" | "download";
export type EntityIndexBulkActionType = "submit" | "delete" | "download";
export type EntityIndexMetricScope = Extract<MetricsCardScope, "total" | "filtered" | "selected">;

const ENTITY_INDEX_FILTER_FIELDS = ["status", "change_request_status"] as const;

type EntityIndexFilterField = (typeof ENTITY_INDEX_FILTER_FIELDS)[number];
/** The selected values of each filter. An empty list means the filter is not active. */
export type EntityIndexFilterValues = Record<EntityIndexFilterField, readonly string[]>;

/** Maps the sortable site and nursery table column keys to their GA4 `sort_field` value. */
const SORT_FIELD_BY_COLUMN: Partial<Record<string, string>> = {
  createdAt: "date_created",
  name: "name",
  status: "status",
  update: "change_request_status",
  updateRequestStatus: "change_request_status",
  updatedAt: "latest_update"
};

const toFilterValue = (values: readonly string[]): string => [...values].sort().join(",");

const countActiveFilters = (values: EntityIndexFilterValues): number =>
  ENTITY_INDEX_FILTER_FIELDS.filter(filterField => values[filterField].length > 0).length;

/**
 * GA4 tracking for the sites and nurseries index tables, bound to the page_context of the page that shows them.
 * Metric cards are reported as viewed once per project for the lifetime of the returned object.
 */
export const createEntityIndexAnalytics = (pageContext: PageContext) => {
  const viewedMetricProjects = new Set<string>();

  const track = (eventName: ReportsIndexEventName, params: Ga4EventParams): void => {
    trackReportsIndexEvent(eventName, { page_context: pageContext, ...params });
  };

  return {
    /** A preset or Clear all replaces all individual field events for that interaction. */
    trackFiltersChanged: ({
      previous,
      next,
      clearedAll,
      needsAction
    }: {
      previous: EntityIndexFilterValues;
      next: EntityIndexFilterValues;
      clearedAll: boolean;
      needsAction?: NeedsActionChange;
    }) => {
      const activeFilterCount = countActiveFilters(next);

      if (clearedAll || needsAction != null) {
        if (clearedAll && countActiveFilters(previous) === 0) return;

        track("index_filter_applied", {
          filter_field: clearedAll ? "all" : "needs_action",
          filter_action: clearedAll ? "cleared_all" : needsAction,
          is_default_filter: false,
          active_filter_count: activeFilterCount
        });
        return;
      }

      for (const filterField of ENTITY_INDEX_FILTER_FIELDS) {
        const filterValue = toFilterValue(next[filterField]);
        if (filterValue === toFilterValue(previous[filterField])) continue;

        const isActive = filterValue !== "";
        track("index_filter_applied", {
          filter_field: filterField,
          filter_value: isActive ? filterValue : undefined,
          is_default_filter: false,
          filter_action: isActive ? "applied" : "removed",
          active_filter_count: activeFilterCount
        });
        return;
      }
    },

    trackSortApplied: ({ key, order }: SortColumn) => {
      const sortField = SORT_FIELD_BY_COLUMN[key];
      // An empty order means the sort was removed, which is not a sort choice.
      if (sortField == null || order === "") return;

      track("index_sort_applied", { sort_field: sortField, sort_direction: order === "desc" ? "desc" : "asc" });
    },

    trackSearchUsed: (resultCount: number) => {
      track("index_search_used", { search_scope: "profile_name", result_count: resultCount });
    },

    trackRowActionClicked: ({
      actionType,
      entityType,
      entityId,
      status
    }: {
      actionType: EntityIndexRowActionType;
      entityType: EntityIndexEntityType;
      entityId: string;
      status: string | null;
    }) => {
      track("index_row_action_clicked", {
        action_type: actionType,
        entity_type: entityType,
        entity_id: entityId,
        status
      });
    },

    trackSelectionChanged: ({
      selectionCount,
      eligibleCount
    }: {
      selectionCount: number;
      /** How many of the selected rows a status-gated bulk action (submit, delete) applies to. */
      eligibleCount: number;
    }) => {
      track("index_selection_changed", {
        selection_count: selectionCount,
        has_mixed_eligibility: eligibleCount > 0 && eligibleCount < selectionCount
      });
    },

    trackBulkActionSubmitted: ({
      actionType,
      selectedCount,
      eligibleCount
    }: {
      actionType: EntityIndexBulkActionType;
      selectedCount: number;
      eligibleCount: number;
    }) => {
      track("index_bulk_action_submitted", {
        action_type: actionType,
        selected_count: selectedCount,
        eligible_count: Math.min(eligibleCount, selectedCount)
      });
    },

    trackAccordionExpanded: (projectUuid: string) => {
      trackReportEvent("accordion_expanded", {
        entity_type: "project",
        entity_id: projectUuid,
        page_context: pageContext,
        accordion_context: ACCORDION_CONTEXT_PROJECT_SUBGROUP
      });
    },

    trackMetricsCardsViewed: ({
      projectUuid,
      framework,
      metricScope
    }: {
      projectUuid: string;
      framework: MetricsCardFramework;
      metricScope: EntityIndexMetricScope;
    }) => {
      if (viewedMetricProjects.has(projectUuid)) return;

      viewedMetricProjects.add(projectUuid);
      trackMetricsCardAnalyticsEvent("metrics_card_viewed", {
        entityType: "project",
        entityId: projectUuid,
        pageContext,
        framework,
        metricScope
      });
    },

    trackMetricsCardTooltipEngaged: ({
      projectUuid,
      framework,
      metricScope,
      metricName
    }: {
      projectUuid: string;
      framework: MetricsCardFramework;
      metricScope: EntityIndexMetricScope;
      metricName: string;
    }) => {
      trackMetricsCardAnalyticsEvent("metrics_card_tooltip_engaged", {
        entityType: "project",
        entityId: projectUuid,
        metricLabel: metricName,
        pageContext,
        framework,
        metricScope
      });
    }
  };
};

export type EntityIndexAnalytics = ReturnType<typeof createEntityIndexAnalytics>;
