import { useT } from "@transifex/react";
import { castArray, sortBy } from "lodash";

import { EntityProjectsMetaIndexQueryParams } from "@/generated/v3/entityService/entityServiceComponents";
import { ProjectMetaDto } from "@/generated/v3/entityService/entityServiceSchemas";
import { UserFramework } from "@/generated/v3/userService/userServiceSchemas";
import { Filter } from "@/types/connection";

export type MyProjectsFilterOption = { value: string; title: string };

export const MY_PROJECTS_FILTER_KEYS = ["statuses", "plantingStatuses", "programmes", "countries"] as const;

export type MyProjectsFilterKey = (typeof MY_PROJECTS_FILTER_KEYS)[number];

export type MyProjectsFilters = Record<MyProjectsFilterKey, string[]>;

export type MyProjectsFilterOptions = Record<MyProjectsFilterKey, MyProjectsFilterOption[]>;

export const EMPTY_MY_PROJECTS_FILTERS: MyProjectsFilters = {
  statuses: [],
  plantingStatuses: [],
  programmes: [],
  countries: []
};

type PlantingStatusFilter = NonNullable<EntityProjectsMetaIndexQueryParams["plantingStatus"]>[number];

type ProjectStatusFilter = NonNullable<EntityProjectsMetaIndexQueryParams["status"]>[number];

type Translate = ReturnType<typeof useT>;

export const getFilterCategoryLabels = (t: Translate): Record<MyProjectsFilterKey, string> => ({
  statuses: t("Set Up Status"),
  plantingStatuses: t("Planting Status"),
  programmes: t("Programme"),
  countries: t("Country")
});

export const getProjectStatusOptions = (t: Translate): MyProjectsFilterOption[] => [
  { value: "draft", title: t("Draft") },
  { value: "pending-approval", title: t("Pending Approval") },
  { value: "information-required", title: t("Information Required") },
  { value: "approved", title: t("Approved") }
];

export const getPlantingStatusOptions = (t: Translate): MyProjectsFilterOption[] => [
  { value: "not-started", title: t("Not Started") },
  { value: "in-progress", title: t("In Progress") },
  { value: "completed", title: t("Complete") },
  { value: "not-available", title: t("Not Available") }
];

export const getProgrammeOptions = (frameworks: UserFramework[]): MyProjectsFilterOption[] =>
  sortBy(
    frameworks.map(({ slug, name }) => ({ value: slug, title: name })),
    "title"
  );

const PROJECT_STATUS_FILTERS: ProjectStatusFilter[] = ["draft", "pending-approval", "information-required", "approved"];

const PLANTING_STATUS_FILTERS: PlantingStatusFilter[] = ["not-started", "in-progress", "completed", "not-available"];

const NOT_AVAILABLE_STATUSES: PlantingStatusFilter[] = [
  "not-available",
  "no-restoration-expected",
  "replacement-planting"
];

const isProjectStatusFilter = (value: string): value is ProjectStatusFilter =>
  PROJECT_STATUS_FILTERS.some(status => status === value);

const isPlantingStatusFilter = (value: string): value is PlantingStatusFilter =>
  PLANTING_STATUS_FILTERS.some(status => status === value);

const toPlantingStatusFilter = (statuses: string[]) =>
  statuses
    .filter(isPlantingStatusFilter)
    .flatMap(status => (status === "not-available" ? NOT_AVAILABLE_STATUSES : [status]));

const valuesOrUndefined = <T>(values: T[]) => (values.length === 0 ? undefined : values);

export const toProjectMetaFilter = (
  query: string,
  { statuses, plantingStatuses, programmes, countries }: MyProjectsFilters
): Filter<EntityProjectsMetaIndexQueryParams> => ({
  search: query === "" ? undefined : query,
  status: valuesOrUndefined(statuses.filter(isProjectStatusFilter)),
  plantingStatus: valuesOrUndefined(toPlantingStatusFilter(plantingStatuses)),
  frameworkKey: valuesOrUndefined(programmes),
  country: valuesOrUndefined(countries)
});

type ProjectFacets = Pick<ProjectMetaDto, "frameworkKey" | "level0Project">;

const getProjectProgrammes = ({ frameworkKey }: ProjectFacets) => (frameworkKey == null ? [] : [frameworkKey]);

const getProjectCountries = ({ level0Project }: ProjectFacets): string[] => castArray(level0Project ?? []);

const matchesSelection = (selected: string[], values: string[]) =>
  selected.length === 0 || values.some(value => selected.includes(value));

const keepAvailable = (options: MyProjectsFilterOption[], available: string[], selected: string[]) =>
  options.filter(({ value }) => available.includes(value) || selected.includes(value));

/**
 * Narrows the Programme options to those used by projects in the selected countries, and the Country
 * options to those used by projects in the selected programmes, so the filter panel never offers a
 * combination that can only return an empty state. Selected values are always kept.
 */
export const narrowFilterOptions = (
  options: MyProjectsFilterOptions,
  projects: ProjectFacets[],
  { programmes, countries }: MyProjectsFilters
): MyProjectsFilterOptions => {
  const availableProgrammes = projects
    .filter(project => matchesSelection(countries, getProjectCountries(project)))
    .flatMap(getProjectProgrammes);
  const availableCountries = projects
    .filter(project => matchesSelection(programmes, getProjectProgrammes(project)))
    .flatMap(getProjectCountries);

  return {
    ...options,
    programmes: keepAvailable(options.programmes, availableProgrammes, programmes),
    countries: keepAvailable(options.countries, availableCountries, countries)
  };
};
