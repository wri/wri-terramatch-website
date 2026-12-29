import { useT } from "@transifex/react";
import { groupBy, isEqual } from "lodash";
import { FC, useCallback, useMemo } from "react";

import PageContent from "@/components/extensive/PageElements/PageContent/PageContent";
import { useGadmOptions } from "@/connections/Gadm";
import { useIndexUrlSearch } from "@/hooks/useIndexViewState";
import { useUrlFilters } from "@/hooks/useUrlFilters";
import { useUserTasks } from "@/hooks/useUserTasks";
import NoResults from "@/redesignComponents/content/NoResults/NoResults";
import ResponsiveTypography from "@/styles/ResponsiveTypography";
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
  const { setQuery, debouncedQuery: query, inputKey } = useIndexUrlSearch();
  const { filters: urlFilters, setFilters: setUrlFilters } = useUrlFilters(TASKS_FILTER_URL_KEYS);
  const filters = useMemo(() => fromTasksUrlFilters(urlFilters), [urlFilters]);
  const gadmOptions = useGadmOptions({ level: 0 });
  const countryOptions = useMemo(() => gadmOptions ?? [], [gadmOptions]);

  const filterOptions = useMemo(() => getTasksFilterOptions(t, tasks, countryOptions), [countryOptions, t, tasks]);
  const visibleTasks = useMemo(() => filterTasks(tasks, query, filters), [filters, query, tasks]);
  const tasksBySection = useMemo(() => groupBy(visibleTasks, getUserTaskSection), [visibleTasks]);
  const sectionLabels = getTaskSectionLabels(t);
  const isFiltered = query !== "" || !isEqual(filters, EMPTY_TASKS_FILTERS);

  const applyFilters = useCallback(
    (nextFilters: TasksFilters) => setUrlFilters(toTasksUrlFilters(nextFilters)),
    [setUrlFilters]
  );
  const clearFilters = useCallback(() => applyFilters(EMPTY_TASKS_FILTERS), [applyFilters]);

  return (
    <>
      <ResponsiveTypography />
      <title>{t("Tasks")}</title>
      <TasksHeader
        key={inputKey}
        pendingCount={tasksBySection.pending?.length ?? 0}
        filters={filters}
        filterOptions={filterOptions}
        onApplyFilters={applyFilters}
        onClearFilters={clearFilters}
        initialQuery={query}
        onQueryChange={setQuery}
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
