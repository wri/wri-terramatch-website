import { restorationStrategyType, targetLandUseType } from "@/constants/polygons";
import { type PolygonStatus, POLYGON_STATUSES } from "@/constants/polygonStatuses";
import { type ValidationCheckKey, VALIDATION_CHECK_KEYS } from "@/constants/validationChecks";
import { SitePolygonsIndexQueryParams } from "@/generated/v3/researchService/researchServiceComponents";
import type { SitePolygonSummaryDto } from "@/generated/v3/researchService/researchServiceSchemas";
import { toUrlValue, UrlFilters } from "@/hooks/useUrlFilters";

type Translate = (key: string, params?: Record<string, unknown>) => string;

export type SubmissionCycleOption = "1" | "2" | "3" | "4" | "5";

export const SUBMISSION_CYCLE_OPTIONS: SubmissionCycleOption[] = ["1", "2", "3", "4", "5"];

export const SUBMISSION_CYCLE_LABELS: Record<SubmissionCycleOption, string> = {
  "1": "1",
  "2": "2",
  "3": "3",
  "4": "4",
  "5": "5"
};

export const isSubmissionCycleOption = (value: string): value is SubmissionCycleOption =>
  SUBMISSION_CYCLE_OPTIONS.includes(value as SubmissionCycleOption);

export const normalizeSubmissionCycle = (value: string | null | undefined): SubmissionCycleOption[] =>
  value != null && isSubmissionCycleOption(value) ? [value] : [];

export const formatSubmissionCycleDisplay = (values: SubmissionCycleOption[]): string =>
  values.length > 0 ? values.map(value => SUBMISSION_CYCLE_LABELS[value]).join(", ") : "—";

export type PolygonSubmissionStatus = PolygonStatus;
export const POLYGON_VALIDATION_STATUSES = ["not_checked", "failed", "partial", "passed"] as const;

export type PolygonValidationStatus = (typeof POLYGON_VALIDATION_STATUSES)[number];

export type PolygonIssue = Exclude<ValidationCheckKey, "overlap">;

export const POLYGON_ISSUE_OPTIONS = VALIDATION_CHECK_KEYS.filter(
  (check): check is PolygonIssue => check !== "overlap"
);

export type SiteFilterOption = { label: string; value: string };

export const toSiteFilterOption = ({ uuid, name }: { uuid: string; name: string | null }): SiteFilterOption => ({
  value: uuid,
  label: name ?? uuid
});

export type PolygonFilterState = {
  sites: SiteFilterOption[];
  polygonStatus: PolygonSubmissionStatus[];
  validationStatus: PolygonValidationStatus[];
  plantStartFrom: string;
  plantStartTo: string;
  calcAreaMin: number | null;
  calcAreaMax: number | null;
  practice: restorationStrategyType[];
  targetSys: targetLandUseType[];
  submissionCycle: SubmissionCycleOption[];
  issues: PolygonIssue[];
  hasOverlap: boolean;
  hasDisturbance: boolean;
  showDeleted: boolean;
};

export const EMPTY_POLYGON_FILTERS: PolygonFilterState = {
  sites: [],
  polygonStatus: [],
  validationStatus: [],
  plantStartFrom: "",
  plantStartTo: "",
  calcAreaMin: null,
  calcAreaMax: null,
  practice: [],
  targetSys: [],
  submissionCycle: [],
  issues: [],
  hasOverlap: false,
  hasDisturbance: false,
  showDeleted: false
};

type SelectOption<T extends string> = { value: T; label: string };

/** Keeps only the selected values that exist in the option list, typed as that list's values. */
export const selectedOptionValues = <T extends string>(options: { value: T }[], selected: string[]): T[] =>
  options.filter(({ value }) => selected.includes(value)).map(({ value }) => value);

/** Appends each option's polygon count to its label; options are left as-is until counts have loaded. */
export const withOptionCounts = <T extends string>(
  t: Translate,
  options: SelectOption<T>[],
  counts: Record<string, number> | undefined
): SelectOption<T>[] =>
  counts == null
    ? options
    : options.map(option => ({
        ...option,
        label: t("{label} ({count})", { label: option.label, count: (counts[option.value] ?? 0).toLocaleString() })
      }));

/** Converts drawer filter state (applied or draft) plus a search term into the v3 site polygon query filter. */
export const toSitePolygonFilter = (filters: PolygonFilterState, search: string) => {
  const filter: Record<string, unknown> = {};
  if (search !== "") {
    filter.search = search;
    filter.searchFields = ["polyName", "polygonUuid"];
  }
  if (filters.showDeleted) {
    filter.deletedOnly = true;
    return filter as Partial<SitePolygonsIndexQueryParams>;
  }

  if (filters.polygonStatus.length > 0) filter.polygonStatus = filters.polygonStatus;
  if (filters.validationStatus.length > 0) filter.validationStatus = filters.validationStatus;
  if (filters.plantStartFrom !== "") filter.plantStartFrom = `${filters.plantStartFrom}T00:00:00.000Z`;
  if (filters.plantStartTo !== "") filter.plantStartTo = `${filters.plantStartTo}T00:00:00.000Z`;
  if (filters.calcAreaMin != null) filter.calcAreaMin = filters.calcAreaMin;
  if (filters.calcAreaMax != null) filter.calcAreaMax = filters.calcAreaMax;
  if (filters.practice.length > 0) filter.practice = filters.practice;
  if (filters.targetSys.length > 0) filter.targetSys = filters.targetSys;
  if (filters.submissionCycle.length > 0) filter.submissionCycle = filters.submissionCycle;
  // TODO (TM-4442): send `filters.issues` when the API can filter polygons by check.
  if (filters.hasOverlap) filter.hasOverlap = true;
  if (filters.hasDisturbance) filter.hasDisturbance = true;
  return filter as Partial<SitePolygonsIndexQueryParams>;
};

export type CalcAreaRange = Pick<PolygonFilterState, "calcAreaMin" | "calcAreaMax">;

export type CalcAreaBounds = { min: number; max: number };

export const toCalcAreaBounds = (summary: SitePolygonSummaryDto | null | undefined): CalcAreaBounds | undefined => {
  if (summary?.minCalcArea == null || summary.maxCalcArea == null) return undefined;
  const { minCalcArea, maxCalcArea } = summary;
  if (Math.round(maxCalcArea * 100) <= Math.round(minCalcArea * 100)) return undefined;
  return { min: Math.floor(minCalcArea * 100) / 100, max: Math.ceil(maxCalcArea * 100) / 100 };
};

export const formatHectares = (value: number): string => value.toLocaleString("en-US", { maximumFractionDigits: 2 });

export const formatCalcAreaRange = (t: Translate, { calcAreaMin, calcAreaMax }: CalcAreaRange): string | undefined => {
  if (calcAreaMin != null && calcAreaMax != null) {
    return t("{min}–{max} ha", { min: formatHectares(calcAreaMin), max: formatHectares(calcAreaMax) });
  }
  if (calcAreaMin != null) return t("At least {value} ha", { value: formatHectares(calcAreaMin) });
  if (calcAreaMax != null) return t("Up to {value} ha", { value: formatHectares(calcAreaMax) });
  return undefined;
};

export const TARGET_LAND_USE_VALUES: targetLandUseType[] = [
  "agroforest",
  "agricultural-land",
  "grassland",
  "mangrove",
  "open-natural-ecosystem",
  "natural-forest",
  "peatland",
  "riparian-area-or-wetland",
  "silvopasture",
  "urban-forest",
  "woodlot-or-plantation"
];

export const RESTORATION_PRACTICE_VALUES: restorationStrategyType[] = [
  "tree-planting",
  "sapling-planting",
  "assisted-natural-regeneration",
  "direct-seeding"
];

/**
 * The URL query params that hold the search term and filters of a site's polygon table. The site filter isn't
 * kept: the table is already scoped to its site.
 */
export const POLYGON_FILTER_URL_KEYS = [
  "search",
  "polygonStatus",
  "validationStatus",
  "plantStartFrom",
  "plantStartTo",
  "calcAreaMin",
  "calcAreaMax",
  "practice",
  "targetSys",
  "submissionCycle",
  "issues",
  "hasOverlap",
  "hasDisturbance",
  "showDeleted"
] as const;

type PolygonFilterUrlFilters = UrlFilters<(typeof POLYGON_FILTER_URL_KEYS)[number]>;

/** The values that are in `allowed`, so a hand edited URL can't send the API a value it doesn't accept. */
const allowedValues = <T extends string>(allowed: readonly T[], values: string[]): T[] =>
  values.filter((value): value is T => allowed.some(option => option === value));

const toNumberOrNull = ([value]: string[]) => {
  const number = value == null || value === "" ? NaN : Number(value);
  return Number.isFinite(number) ? number : null;
};

const URL_FLAG = "true";

export const fromPolygonFilterUrl = (url: PolygonFilterUrlFilters) => ({
  search: url.search[0] ?? "",
  filters: {
    ...EMPTY_POLYGON_FILTERS,
    polygonStatus: allowedValues(POLYGON_STATUSES, url.polygonStatus),
    validationStatus: allowedValues(POLYGON_VALIDATION_STATUSES, url.validationStatus),
    plantStartFrom: url.plantStartFrom[0] ?? "",
    plantStartTo: url.plantStartTo[0] ?? "",
    calcAreaMin: toNumberOrNull(url.calcAreaMin),
    calcAreaMax: toNumberOrNull(url.calcAreaMax),
    practice: allowedValues(RESTORATION_PRACTICE_VALUES, url.practice),
    targetSys: allowedValues(TARGET_LAND_USE_VALUES, url.targetSys),
    submissionCycle: allowedValues(SUBMISSION_CYCLE_OPTIONS, url.submissionCycle),
    issues: allowedValues(POLYGON_ISSUE_OPTIONS, url.issues),
    hasOverlap: url.hasOverlap[0] === URL_FLAG,
    hasDisturbance: url.hasDisturbance[0] === URL_FLAG,
    showDeleted: url.showDeleted[0] === URL_FLAG
  }
});

export const toPolygonFilterUrl = (filters: PolygonFilterState): Omit<PolygonFilterUrlFilters, "search"> => ({
  polygonStatus: filters.polygonStatus,
  validationStatus: filters.validationStatus,
  plantStartFrom: toUrlValue(filters.plantStartFrom),
  plantStartTo: toUrlValue(filters.plantStartTo),
  calcAreaMin: filters.calcAreaMin == null ? [] : [String(filters.calcAreaMin)],
  calcAreaMax: filters.calcAreaMax == null ? [] : [String(filters.calcAreaMax)],
  practice: filters.practice,
  targetSys: filters.targetSys,
  submissionCycle: filters.submissionCycle,
  issues: filters.issues,
  hasOverlap: filters.hasOverlap ? [URL_FLAG] : [],
  hasDisturbance: filters.hasDisturbance ? [URL_FLAG] : [],
  showDeleted: filters.showDeleted ? [URL_FLAG] : []
});
