import type { useT } from "@transifex/react";

import { toUrlValue, UrlFilters } from "@/hooks/useUrlFilters";
import type { ReportPeriod } from "@/pages/reports/reportPeriodFilter";

export type ReportTypeOption =
  | "project-report"
  | "site-report"
  | "nursery-report"
  | "disturbance-report"
  | "srp-report"
  | "financial-report";

export type ReportFilterState = {
  reportTypes: ReportTypeOption[];
  statuses: string[];
  updateStatuses: string[];
  dueDateFrom: string;
  dueDateTo: string;
  dueMonth: string;
  dueYear: string;
};

export const EMPTY_REPORT_FILTERS: ReportFilterState = {
  reportTypes: [],
  statuses: [],
  updateStatuses: [],
  dueDateFrom: "",
  dueDateTo: "",
  dueMonth: "",
  dueYear: ""
};

export const getDefaultProgressFiltersForSource = (source: "project" | "site" | "nursery"): ReportFilterState => {
  if (source === "site") {
    return { ...EMPTY_REPORT_FILTERS, reportTypes: ["site-report"] };
  }
  if (source === "nursery") {
    return { ...EMPTY_REPORT_FILTERS, reportTypes: ["nursery-report"] };
  }
  return EMPTY_REPORT_FILTERS;
};

export const isProgressReportType = (
  value: string | undefined
): value is Extract<ReportTypeOption, "project-report" | "site-report" | "nursery-report"> =>
  value === "project-report" || value === "site-report" || value === "nursery-report";

const REPORT_TYPE_OPTIONS: ReportTypeOption[] = [
  "project-report",
  "site-report",
  "nursery-report",
  "disturbance-report",
  "srp-report",
  "financial-report"
];

const isReportTypeOption = (value: string | undefined): value is ReportTypeOption =>
  REPORT_TYPE_OPTIONS.some(option => option === value);

export const getInitialReportFilters = (
  source: "project" | "site" | "nursery",
  reportType?: string,
  period?: ReportPeriod
): ReportFilterState => {
  const filters = isReportTypeOption(reportType)
    ? { ...EMPTY_REPORT_FILTERS, reportTypes: [reportType] }
    : getDefaultProgressFiltersForSource(source);
  return period == null ? filters : { ...filters, dueMonth: period.month, dueYear: period.year };
};

/** The URL query params that hold the report filters of the reports index tab in view. */
export const REPORT_FILTER_URL_KEYS = [
  "reportType",
  "status",
  "updateStatus",
  "dueMonth",
  "dueYear",
  "dueDateFrom",
  "dueDateTo"
] as const;

type ReportFilterUrlFilters = UrlFilters<(typeof REPORT_FILTER_URL_KEYS)[number]>;

export const fromReportFilterUrl = ({
  reportType,
  status,
  updateStatus,
  dueMonth,
  dueYear,
  dueDateFrom,
  dueDateTo
}: ReportFilterUrlFilters): ReportFilterState => ({
  reportTypes: reportType.filter(isReportTypeOption),
  statuses: status,
  updateStatuses: updateStatus,
  dueMonth: dueMonth[0] ?? "",
  dueYear: dueYear[0] ?? "",
  dueDateFrom: dueDateFrom[0] ?? "",
  dueDateTo: dueDateTo[0] ?? ""
});

export const toReportFilterUrl = ({
  reportTypes,
  statuses,
  updateStatuses,
  dueMonth,
  dueYear,
  dueDateFrom,
  dueDateTo
}: ReportFilterState): ReportFilterUrlFilters => ({
  reportType: reportTypes,
  status: statuses,
  updateStatus: updateStatuses,
  dueMonth: toUrlValue(dueMonth),
  dueYear: toUrlValue(dueYear),
  dueDateFrom: toUrlValue(dueDateFrom),
  dueDateTo: toUrlValue(dueDateTo)
});

export const formatDueDateRangeLabel = (from: string, to: string) => {
  if (from !== "" && to !== "") return `${from} — ${to}`;
  return from !== "" ? from : to;
};

/**
 * Which time period control the filters offer. Progress reports are filed on a fixed set of
 * reporting months, so they refine by month and/or year. Annual SRP and financial reports only report
 * on a year. Disturbances happen on an arbitrary date, so they keep the range picker.
 */
export type ReportPeriodControl = "month-year" | "year" | "date-range";

export const getReportPeriodControl = (activeTab: string, reportTypes: ReportTypeOption[]): ReportPeriodControl => {
  if (reportTypes.includes("disturbance-report")) return "date-range";
  return activeTab === "progress-reports" ? "month-year" : "year";
};

export const clearReportPeriodFilters = (filters: ReportFilterState): ReportFilterState => ({
  ...filters,
  dueDateFrom: "",
  dueDateTo: "",
  dueMonth: "",
  dueYear: ""
});

const PROGRESS_REPORT_TYPES: ReportTypeOption[] = ["project-report", "site-report", "nursery-report"];
const ADDITIONAL_REPORT_TYPES: ReportTypeOption[] = ["srp-report", "disturbance-report"];

const REPORT_TYPES_BY_TAB: Record<string, ReportTypeOption[]> = {
  "additional-reports": ADDITIONAL_REPORT_TYPES,
  "financial-reports": []
};

/**
 * The filters that apply on an index tab. The filters are shared across tabs, so this drops the report
 * types and period fields that the tab does not offer, so nothing filters a list on a control that is not on screen.
 */
export const getFiltersForReportsTab = (filters: ReportFilterState, tab: string): ReportFilterState => {
  const allowed = REPORT_TYPES_BY_TAB[tab] ?? PROGRESS_REPORT_TYPES;
  const next = { ...filters, reportTypes: filters.reportTypes.filter(type => allowed.includes(type)) };
  switch (getReportPeriodControl(tab, next.reportTypes)) {
    case "date-range":
      return { ...next, dueMonth: "", dueYear: "" };
    case "year":
      return { ...next, dueMonth: "", dueDateFrom: "", dueDateTo: "" };
    default:
      return { ...next, dueDateFrom: "", dueDateTo: "" };
  }
};

type DateFormatter = (date?: string | number | Date | null, pattern?: string) => string;

export const formatMonthLabel = (month: string, format: DateFormatter) =>
  format(new Date(2000, Number(month) - 1, 1), "LLLL");

export const formatReportPeriodLabel = (filters: ReportFilterState, format: DateFormatter): string | undefined => {
  if (filters.dueMonth !== "" && filters.dueYear !== "") {
    return `${formatMonthLabel(filters.dueMonth, format)} ${filters.dueYear}`;
  }
  if (filters.dueMonth !== "") return formatMonthLabel(filters.dueMonth, format);
  if (filters.dueYear !== "") return filters.dueYear;
  if (filters.dueDateFrom !== "" || filters.dueDateTo !== "") {
    return formatDueDateRangeLabel(filters.dueDateFrom, filters.dueDateTo);
  }
  return undefined;
};

type ReportTypeSelectOption = { value: ReportTypeOption; label: string };

export const getProgressReportTypeOptions = (t: typeof useT): ReportTypeSelectOption[] => [
  { value: "project-report", label: t("Project Reports") },
  { value: "site-report", label: t("Site Reports") },
  { value: "nursery-report", label: t("Nursery Reports") }
];

export const getAdditionalReportTypeOptions = (t: typeof useT): ReportTypeSelectOption[] => [
  { value: "srp-report", label: t("Annual SRP") },
  { value: "disturbance-report", label: t("Disturbance Reports") }
];

export const getEntityProfileReportTypeOptions = (t: typeof useT): ReportTypeSelectOption[] => [
  { value: "project-report", label: t("Project Reports") },
  { value: "site-report", label: t("Site Reports") },
  { value: "nursery-report", label: t("Nursery Reports") },
  { value: "srp-report", label: t("Annual SRP") },
  { value: "disturbance-report", label: t("Disturbance Reports") }
];

/**
 * On a site or nursery profile the reports are already scoped to that entity's report type, so the
 * report type filter is not offered.
 */
export const hasReportTypeFilter = (
  source: "project" | "site" | "nursery",
  entityProfile: boolean,
  activeTab: string
) => activeTab !== "financial-reports" && (!entityProfile || source === "project");

export const getReportTypeLabels = (t: typeof useT): Record<ReportTypeOption, string> => ({
  "project-report": t("Project Reports"),
  "site-report": t("Site Reports"),
  "nursery-report": t("Nursery Reports"),
  "disturbance-report": t("Disturbance Reports"),
  "srp-report": t("Annual Reports"),
  "financial-report": t("Financial Reports")
});
