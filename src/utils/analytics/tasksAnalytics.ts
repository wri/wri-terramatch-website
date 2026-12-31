import { validate as isUuid } from "uuid";

import { TasksFilterKey, TasksFilters } from "@/pages/tasks/tasksFilters";
import { PAGE_CONTEXT_TASKS_INDEX } from "@/utils/analytics/pageContext";
import { consumeSideNavigationClick, getPreviousVisitedPath } from "@/utils/analytics/visitHistory";
import { Ga4EventParams, ReportsIndexEventName, trackReportsIndexEvent, trackTasksEvent } from "@/utils/ga4";
import { getUserTaskSection, USER_TASK_CATEGORIES, UserTask, UserTaskCategory } from "@/utils/userTasks";

export type TasksEntryPoint = "email" | "side_navigation" | "homepage" | "direct" | "other";
export type TaskActionType = "view_reports";

const TASKS_PATH = "/tasks";
const HOME_PATH = "/home";

/** Maps each Tasks filter to its GA4 `filter_field` value. */
const FILTER_FIELD_BY_KEY: Record<TasksFilterKey, string> = {
  projects: "project",
  categories: "category",
  countries: "country",
  sections: "task_status"
};

const FILTER_KEYS = Object.keys(FILTER_FIELD_BY_KEY) as TasksFilterKey[];

/** The GA4 `filter_value` of each task status. Other sections have none. */
const TASK_STATUS_VALUES: Partial<Record<string, string>> = { pending: "Pending", completed: "Completed" };

/** How the user got to the Tasks page. The order of the checks matters. */
const getEntryPoint = (search: string): TasksEntryPoint => {
  const isFromSideNavigation = consumeSideNavigationClick(TASKS_PATH);
  if (new URLSearchParams(search).get("utm_medium") === "email") return "email";
  if (isFromSideNavigation) return "side_navigation";

  const previousPath = getPreviousVisitedPath();
  if (previousPath === HOME_PATH) return "homepage";
  return previousPath == null ? "direct" : "other";
};

export const trackTasksOpened = ({ search, pendingCount }: { search: string; pendingCount: number }): void => {
  trackTasksEvent("activity_center_opened", {
    tab: "tasks",
    entry_point: getEntryPoint(search),
    pending_count: pendingCount
  });
};

export const trackTaskActionClicked = (task: UserTask, actionType: TaskActionType): void => {
  const section = getUserTaskSection(task);

  trackTasksEvent("task_action_clicked", {
    task_id: isUuid(task.uuid) ? task.uuid : undefined,
    task_category: task.category,
    // GA4 only knows pending and completed tasks, so tasks that need no action send no state.
    task_state: section === "no-action-required" ? undefined : section,
    action_type: actionType,
    // Anything but a UUID could be a name, such as in the mocked tasks, so it isn't sent.
    project_id: isUuid(task.projectUuid) ? task.projectUuid : undefined,
    // The page's tasks don't carry their project's framework yet.
    framework: undefined
  });
};

const track = (eventName: ReportsIndexEventName, params: Ga4EventParams): void => {
  trackReportsIndexEvent(eventName, { page_context: PAGE_CONTEXT_TASKS_INDEX, ...params });
};

export const trackTasksSearchUsed = (resultCount: number): void => {
  track("index_search_used", { search_scope: "project", result_count: resultCount });
};

const toFilterValue = (values: readonly string[]): string => [...values].sort().join(",");

const countActiveFilters = (filters: TasksFilters): number => FILTER_KEYS.filter(key => filters[key].length > 0).length;

/** The selected values that can be sent. Filters come from the URL, which can hold any text. */
const toAllowedValues = (key: TasksFilterKey, values: string[], countries: string[]): string[] => {
  switch (key) {
    case "projects":
      return values.filter(value => isUuid(value));
    case "categories":
      return values.filter(value => USER_TASK_CATEGORIES.includes(value as UserTaskCategory));
    case "countries":
      return values.filter(value => countries.includes(value));
    case "sections":
      return values.flatMap(value => TASK_STATUS_VALUES[value] ?? []);
  }
};

/** Clear all replaces the individual field events. Otherwise each filter that changed is reported. */
export const trackTasksFiltersChanged = ({
  previous,
  next,
  clearedAll,
  countries
}: {
  previous: TasksFilters;
  next: TasksFilters;
  clearedAll: boolean;
  /** The country codes the page offers. */
  countries: string[];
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

  FILTER_KEYS.filter(key => toFilterValue(next[key]) !== toFilterValue(previous[key])).forEach(key => {
    track("index_filter_applied", {
      filter_field: FILTER_FIELD_BY_KEY[key],
      filter_value: toFilterValue(toAllowedValues(key, next[key], countries)),
      filter_action: next[key].length > 0 ? "applied" : "removed",
      active_filter_count: activeFilterCount
    });
  });
};
