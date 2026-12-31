import { useT } from "@transifex/react";
import { groupBy, isEqual } from "lodash";
import { FC, useCallback, useEffect, useMemo, useRef } from "react";
import { useLocation } from "react-router-dom";

import PageContent from "@/components/extensive/PageElements/PageContent/PageContent";
import { useGadmOptions } from "@/connections/Gadm";
import { useIndexUrlSearch } from "@/hooks/useIndexViewState";
import { useSearchTracking } from "@/hooks/useSearchTracking";
import { useUrlFilters } from "@/hooks/useUrlFilters";
import { useUserTasks } from "@/hooks/useUserTasks";
import NoResults from "@/redesignComponents/content/NoResults/NoResults";
import ResponsiveTypography from "@/styles/ResponsiveTypography";
import { trackTasksFiltersChanged, trackTasksOpened, trackTasksSearchUsed } from "@/utils/analytics/tasksAnalytics";
import { getUserTaskSection, USER_TASK_SECTIONS } from "@/utils/userTasks";

import TaskSection from "./components/TaskSection";
import TasksHeader from "./components/TasksHeader";
import {
  EMPTY_TASKS_FILTERS,
  filterTasks,
  fromTasksUrlFilters,
  getTaskSectionLabels,
  getTasksFilterOptions,
  TASKS_FILTER_URL_KEYS,
  TasksFilters,
  toTasksUrlFilters
} from "./tasksFilters";

const TasksPage: FC = () => {
  const t = useT();
  const { tasks } = useUserTasks();
  const { query: searchInput, setQuery, debouncedQuery: query, inputKey } = useIndexUrlSearch();
  const { filters: urlFilters, setFilters: setUrlFilters } = useUrlFilters(TASKS_FILTER_URL_KEYS);
  const filters = useMemo(() => fromTasksUrlFilters(urlFilters), [urlFilters]);
  const gadmOptions = useGadmOptions({ level: 0 });
  const countryOptions = useMemo(() => gadmOptions ?? [], [gadmOptions]);

  const filterOptions = useMemo(() => getTasksFilterOptions(t, tasks, countryOptions), [countryOptions, t, tasks]);
  const visibleTasks = useMemo(() => filterTasks(tasks, query, filters), [filters, query, tasks]);
  const tasksBySection = useMemo(() => groupBy(visibleTasks, getUserTaskSection), [visibleTasks]);
  const sectionLabels = getTaskSectionLabels(t);
  const isFiltered = query !== "" || !isEqual(filters, EMPTY_TASKS_FILTERS);

  const pendingCount = tasksBySection.pending?.length ?? 0;

  const { search } = useLocation();
  const isOpenTrackedRef = useRef(false);
  useEffect(() => {
    if (isOpenTrackedRef.current) return;
    isOpenTrackedRef.current = true;
    trackTasksOpened({ search, pendingCount });
  }, [pendingCount, search]);

  const { trackSearchQueryChanged, trackSearchSubmitted } = useSearchTracking(trackTasksSearchUsed, {
    resultCount: visibleTasks.length,
    loading: searchInput.trim() !== query
  });
  const changeQuery = useCallback(
    (nextQuery: string) => {
      setQuery(nextQuery);
      trackSearchQueryChanged(nextQuery);
    },
    [setQuery, trackSearchQueryChanged]
  );
  const submitQuery = useCallback(
    (nextQuery: string) => {
      setQuery(nextQuery);
      trackSearchSubmitted(nextQuery);
    },
    [setQuery, trackSearchSubmitted]
  );

  const changeFilters = useCallback(
    (nextFilters: TasksFilters, clearedAll: boolean) => {
      const countries = filterOptions.countries.map(({ value }) => value);
      trackTasksFiltersChanged({ previous: filters, next: nextFilters, clearedAll, countries });
      setUrlFilters(toTasksUrlFilters(nextFilters));
    },
    [filterOptions.countries, filters, setUrlFilters]
  );
  const applyFilters = useCallback(
    (nextFilters: TasksFilters, clearedAll = false) => changeFilters(nextFilters, clearedAll),
    [changeFilters]
  );
  const clearFilters = useCallback(() => changeFilters(EMPTY_TASKS_FILTERS, true), [changeFilters]);

  return (
    <>
      <ResponsiveTypography />
      <title>{t("Tasks")}</title>
      <TasksHeader
        key={inputKey}
        pendingCount={pendingCount}
        filters={filters}
        filterOptions={filterOptions}
        onApplyFilters={applyFilters}
        onClearFilters={clearFilters}
        initialQuery={query}
        onQueryChange={changeQuery}
        onQuerySubmit={submitQuery}
      />
      <PageContent className="h-auto flex-1 gap-6 pt-0">
        {visibleTasks.length === 0 ? (
          <NoResults
            className="!px-0"
            title={isFiltered ? t("No tasks found") : t("No tasks yet")}
            description={
              isFiltered
                ? t("We couldn’t find any tasks matching your search or filters. Try adjusting or clearing them.")
                : t("Tasks appear here when your projects have reports to submit or in review.")
            }
          />
        ) : (
          USER_TASK_SECTIONS.filter(section => tasksBySection[section] != null).map(section => (
            <TaskSection
              key={section}
              title={
                section === "pending"
                  ? t("Pending ({count})", { count: tasksBySection[section].length })
                  : sectionLabels[section]
              }
              tasks={tasksBySection[section]}
              countryOptions={countryOptions}
            />
          ))
        )}
      </PageContent>
    </>
  );
};

export default TasksPage;
