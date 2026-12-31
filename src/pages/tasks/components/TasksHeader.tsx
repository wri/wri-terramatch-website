import { Text } from "@chakra-ui/react";
import { useT } from "@transifex/react";
import { FC, useCallback, useMemo, useState } from "react";

import { TasksIcon } from "@/redesignComponents/foundations/Icons";
import type { SelectedFilter } from "@/redesignComponents/navigation/Toolbar/ToolBar.type";
import ToolbarObject from "@/redesignComponents/navigation/Toolbar/ToolbarObject";
import ToolbarTable from "@/redesignComponents/navigation/Toolbar/ToolbarTable/ToolbarTable";
import Link from "@/router/Link";
import { useRouter } from "@/router/useRouter";

import { getTasksFilterLabels, TASKS_FILTER_KEYS, TasksFilterOptions, TasksFilters } from "../tasksFilters";
import TasksFilterDrawer from "./TasksFilterDrawer";

type TasksHeaderProps = {
  pendingCount: number;
  filters: TasksFilters;
  filterOptions: TasksFilterOptions;
  onApplyFilters: (filters: TasksFilters, clearedAll?: boolean) => void;
  onClearFilters: () => void;
  /** The search term in effect when the page loads, shown in the search input. */
  initialQuery: string;
  onQueryChange: (query: string) => void;
  onQuerySubmit: (query: string) => void;
};

const TasksHeader: FC<TasksHeaderProps> = ({
  pendingCount,
  filters,
  filterOptions,
  onApplyFilters,
  onClearFilters,
  initialQuery,
  onQueryChange,
  onQuerySubmit
}) => {
  const t = useT();
  const router = useRouter();
  const [isFilterDrawerOpen, setIsFilterDrawerOpen] = useState(false);
  const openFilterDrawer = useCallback(() => setIsFilterDrawerOpen(true), []);

  const selectedFilters = useMemo<SelectedFilter[]>(() => {
    const labels = getTasksFilterLabels(t);
    return TASKS_FILTER_KEYS.filter(key => filters[key].length > 0).map(key => ({
      category: labels[key],
      label: filters[key].map(value => filterOptions[key].find(option => option.value === value)?.title ?? value),
      onRemove: () => onApplyFilters({ ...filters, [key]: [] })
    }));
  }, [filterOptions, filters, onApplyFilters, t]);

  return (
    <>
      <ToolbarObject
        className="sticky top-0 z-20 !px-6"
        breadcrumbs={{
          linkRouter: router,
          links: [{ icon: <TasksIcon />, label: t("Tasks"), link: "/tasks" }]
        }}
        suffix={
          <Link href="/account" className="underline underline-offset-2">
            <Text as="span" textStyle="200-bold" color="neutral.900">
              {t("My Account Preferences")}
            </Text>
          </Link>
        }
      />
      <ToolbarTable
        className="sticky top-11 z-10 !bg-theme-neutral-200 !px-6 !pb-6 !pt-5 mobile:!mb-0"
        classNameContentLeft="w-full"
        classNameContentSearch="w-[15.25rem] max-w-full mobile:w-auto mobile:min-w-0 mobile:flex-1"
        search={{
          placeholder: t("Search"),
          defaultValue: initialQuery,
          options: [],
          displayResults: "none",
          count: pendingCount,
          label: pendingCount === 1 ? t("Task") : t("Tasks"),
          onQueryChange,
          onSearchSubmit: onQuerySubmit
        }}
        selectedFilters={selectedFilters}
        showClearFilters={selectedFilters.length > 0}
        onClickFilterButton={openFilterDrawer}
        onClearFilters={onClearFilters}
      />
      <TasksFilterDrawer
        open={isFilterDrawerOpen}
        filters={filters}
        options={filterOptions}
        onApplyFilters={onApplyFilters}
        onOpenChange={setIsFilterDrawerOpen}
      />
    </>
  );
};

export default TasksHeader;
