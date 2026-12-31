import type { useT } from "@transifex/react";
import { sortBy, uniqBy } from "lodash";

import { UrlFilters } from "@/hooks/useUrlFilters";
import {
  getUserTaskSection,
  USER_TASK_CATEGORIES,
  USER_TASK_SECTIONS,
  UserTask,
  UserTaskCategory,
  UserTaskSection
} from "@/utils/userTasks";

export type TasksFilterOption = { value: string; title: string };

export const TASKS_FILTER_KEYS = ["projects", "categories", "countries", "sections"] as const;

export type TasksFilterKey = (typeof TASKS_FILTER_KEYS)[number];

export type TasksFilters = Record<TasksFilterKey, string[]>;

export type TasksFilterOptions = Record<TasksFilterKey, TasksFilterOption[]>;

export const EMPTY_TASKS_FILTERS: TasksFilters = {
  projects: [],
  categories: [],
  countries: [],
  sections: []
};

/** The URL query params that hold the filters of the page. */
export const TASKS_FILTER_URL_KEYS = ["project", "category", "country", "taskStatus"] as const;

type TasksUrlFilters = UrlFilters<(typeof TASKS_FILTER_URL_KEYS)[number]>;

export const fromTasksUrlFilters = ({ project, category, country, taskStatus }: TasksUrlFilters): TasksFilters => ({
  projects: project,
  categories: category,
  countries: country,
  sections: taskStatus
});

export const toTasksUrlFilters = ({ projects, categories, countries, sections }: TasksFilters): TasksUrlFilters => ({
  project: projects,
  category: categories,
  country: countries,
  taskStatus: sections
});

type Translate = ReturnType<typeof useT>;

export const getTasksFilterLabels = (t: Translate): Record<TasksFilterKey, string> => ({
  projects: t("Project"),
  categories: t("Category"),
  countries: t("Country"),
  sections: t("Task Status")
});

export const getTaskCategoryLabels = (t: Translate): Record<UserTaskCategory, string> => ({
  applications: t("Applications"),
  "organization-management": t("Organization Management"),
  polygons: t("Polygons"),
  profiles: t("Profiles"),
  reports: t("Reports")
});

export const getTaskSectionLabels = (t: Translate): Record<UserTaskSection, string> => ({
  pending: t("Pending"),
  "no-action-required": t("No Action Required"),
  completed: t("Completed")
});

/** Projects and countries are only offered when the user has a task for them. */
export const getTasksFilterOptions = (
  t: Translate,
  tasks: UserTask[],
  countryOptions: TasksFilterOption[]
): TasksFilterOptions => {
  const categoryLabels = getTaskCategoryLabels(t);
  const sectionLabels = getTaskSectionLabels(t);

  return {
    projects: sortBy(
      uniqBy(
        tasks.map(({ projectUuid, projectName }) => ({ value: projectUuid, title: projectName })),
        "value"
      ),
      "title"
    ),
    categories: USER_TASK_CATEGORIES.map(category => ({ value: category, title: categoryLabels[category] })),
    countries: countryOptions.filter(({ value }) => tasks.some(({ country }) => country === value)),
    sections: USER_TASK_SECTIONS.map(section => ({ value: section, title: sectionLabels[section] }))
  };
};

const matchesFilter = (selected: string[], value: string) => selected.length === 0 || selected.includes(value);

export const filterTasks = (
  tasks: UserTask[],
  query: string,
  { projects, categories, countries, sections }: TasksFilters
): UserTask[] => {
  const term = query.toLowerCase();
  return tasks.filter(
    task =>
      task.projectName.toLowerCase().includes(term) &&
      matchesFilter(projects, task.projectUuid) &&
      matchesFilter(categories, task.category) &&
      matchesFilter(countries, task.country) &&
      matchesFilter(sections, getUserTaskSection(task))
  );
};
