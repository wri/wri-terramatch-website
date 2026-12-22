import { MY_PROJECTS_FILTER_KEYS, MyProjectsFilterKey, MyProjectsFilters } from "@/pages/my-projects/myProjectsFilters";
import type { ProjectCardActionType } from "@/redesignComponents/containers/Cards/ProjectCard/ProjectCard";
import { PAGE_CONTEXT_PROJECTS_INDEX } from "@/utils/analytics/pageContext";
import { Ga4EventParams, ReportsIndexEventName, trackReportsIndexEvent } from "@/utils/ga4";

/** Maps each My Projects filter to its GA4 `filter_field` value. */
const FILTER_FIELD_BY_KEY: Record<MyProjectsFilterKey, string> = {
  statuses: "status",
  plantingStatuses: "planting_status",
  programmes: "framework",
  countries: "country"
};

const toFilterValue = (values: readonly string[]): string => [...values].sort().join(",");

const countActiveFilters = (filters: MyProjectsFilters): number =>
  MY_PROJECTS_FILTER_KEYS.filter(key => filters[key].length > 0).length;

const track = (eventName: ReportsIndexEventName, params: Ga4EventParams): void => {
  trackReportsIndexEvent(eventName, { page_context: PAGE_CONTEXT_PROJECTS_INDEX, ...params });
};

export const trackMyProjectsSearchUsed = (resultCount: number): void => {
  track("index_search_used", { search_scope: "profile_name", result_count: resultCount });
};

/** Clear all replaces the individual field events. Otherwise the first filter that changed is reported. */
export const trackMyProjectsFiltersChanged = ({
  previous,
  next,
  clearedAll
}: {
  previous: MyProjectsFilters;
  next: MyProjectsFilters;
  clearedAll: boolean;
}): void => {
  const activeFilterCount = countActiveFilters(next);

  if (clearedAll) {
    if (countActiveFilters(previous) === 0) return;

    track("index_filter_applied", {
      filter_field: "all",
      filter_action: "cleared_all",
      active_filter_count: activeFilterCount
    });
    return;
  }

  for (const key of MY_PROJECTS_FILTER_KEYS) {
    const filterValue = toFilterValue(next[key]);
    if (filterValue === toFilterValue(previous[key])) continue;

    const isActive = filterValue !== "";
    track("index_filter_applied", {
      filter_field: FILTER_FIELD_BY_KEY[key],
      filter_value: isActive ? filterValue : undefined,
      filter_action: isActive ? "applied" : "removed",
      active_filter_count: activeFilterCount
    });
    return;
  }
};

export const trackMyProjectsRowActionClicked = ({
  actionType,
  status
}: {
  actionType: ProjectCardActionType;
  status: string;
}): void => {
  track("index_row_action_clicked", { action_type: actionType, entity_type: "project", status });
};
