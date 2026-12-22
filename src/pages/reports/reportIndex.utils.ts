import { sumBy, uniq } from "lodash";
import type { ParsedUrlQuery } from "querystring";

import type { EntityUpdateStatusValue } from "@/components/extensive/EntityIndex/EntityUpdateStatus";
import {
  isNeedsActionSelection,
  NEEDS_ACTION_UPDATE_STATUSES,
  NeedsActionSummary
} from "@/components/extensive/EntityIndex/needsAction";
import type { ReportsFilterValues } from "@/context/reports.provider";
import type { FeedbackTagProps } from "@/redesignComponents/actions/Tags/FeedbackTag/FeedbackTag";
import type { TagSubmissionState } from "@/redesignComponents/actions/Tags/TagSubmission/TagSubmission";
import { appendQueryParams } from "@/utils/appendQueryParams";
import { mapStatusToTagStateEntity } from "@/utils/mapStatusToTagStateEntity";

import {
  type ReportFilterState,
  type ReportTypeOption,
  EMPTY_REPORT_FILTERS,
  toReportFilterUrl
} from "./components/reportFilter.constants";
import type {
  AdditionalReport,
  AdditionalReportsEntitySection,
  ReportIndexItem,
  ReportsIndexProjectSection,
  TreeSpeciesUploadPeriod
} from "./reportIndex.types";
import type { ReportPeriod } from "./reportPeriodFilter";

export const REPORTS_INDEX_SOURCES = ["project", "site", "nursery", "organisation"] as const;

export type ReportsIndexSource = (typeof REPORTS_INDEX_SOURCES)[number];

export const REPORTS_INDEX_TABS = ["progress-reports", "additional-reports", "financial-reports"] as const;

export type ReportsIndexTab = (typeof REPORTS_INDEX_TABS)[number];

export const ALL_PROJECTS_VIEW_VALUE = "all";

export const REPORTS_INDEX_PATH = "/reports";

// Mirrors the `i18n.locales` list in next.config.js, so a locale-prefixed href still resolves.
const LOCALE_PREFIX_PATTERN = /^\/(?:en|en-US|es|es-MX|fr-FR|pt-BR)(?=\/)/;

export const REPORT_INDEX_TYPE_TO_ENTITY = {
  "project-report": "projectReports",
  "site-report": "siteReports",
  "nursery-report": "nurseryReports",
  "financial-report": "financialReports",
  "disturbance-report": "disturbanceReports",
  "srp-report": "srpReports"
} as const;

export type ReportsIndexEntity = (typeof REPORT_INDEX_TYPE_TO_ENTITY)[ReportIndexItem["type"]];

const SUBMITTABLE_STATUSES: ReadonlySet<TagSubmissionState> = new Set(["draft", "information-required"]);
const SUBMITTED_UPDATE_REQUEST_STATUSES: ReadonlySet<TagSubmissionState> = new Set([
  "pending-approval",
  "information-required"
]);

const NOTHING_TO_REPORT_TYPES: ReadonlySet<ReportIndexItem["type"]> = new Set(["site-report", "nursery-report"]);

export const isNothingToReportAllowedFor = (reports: ReportIndexItem[]) =>
  reports.every(report => NOTHING_TO_REPORT_TYPES.has(report.type)) && reports.some(isReportNothingToReportEligible);

const NOTHING_TO_REPORT_STATUSES: ReadonlySet<TagSubmissionState> = new Set(["draft", "due"]);

export const getReportsAccordionResetKey = (
  query: string,
  { dueDateFrom, dueDateTo, dueMonth, dueYear, reportTypes, statuses, updateStatuses }: ReportsFilterValues
) =>
  [
    query.trim(),
    dueDateFrom,
    dueDateTo,
    dueMonth,
    dueYear,
    reportTypes.join(","),
    statuses.join(","),
    updateStatuses.join(",")
  ].join(":");

export const isReportsIndexSource = (value: string | undefined): value is ReportsIndexSource =>
  REPORTS_INDEX_SOURCES.some(source => source === value);

export const isReportsIndexTab = (value: string | undefined): value is ReportsIndexTab =>
  REPORTS_INDEX_TABS.some(tab => tab === value);

export const isReportsIndexPath = (href: string | undefined): href is string => {
  if (href == null || href === "") return false;
  const path = href.split("?")[0].replace(LOCALE_PREFIX_PATTERN, "");
  return path === REPORTS_INDEX_PATH;
};

export type ReportsIndexUrlOptions = {
  tab?: ReportsIndexTab;
  view?: string;
  reportType?: string;
  /** All the filters of the tab; supersedes `reportType`. */
  filters?: ReportFilterState;
  search?: string;
};

export const getReportsIndexUrl = (source: ReportsIndexSource, uuid: string, options?: ReportsIndexUrlOptions) => {
  const params = new URLSearchParams({ source, uuid });
  if (options?.tab != null && options.tab !== "progress-reports") {
    params.set("tab", options.tab);
  }
  if (options?.view != null && options.view !== "") {
    params.set("view", options.view);
  }
  if (options?.reportType != null && options.reportType !== "") {
    params.set("reportType", options.reportType);
  }
  if (options?.filters != null) {
    params.delete("reportType");
    for (const [key, values] of Object.entries(toReportFilterUrl(options.filters))) {
      for (const value of values) params.append(key, value);
    }
  }
  if (options?.search != null && options.search !== "") {
    params.set("search", options.search);
  }
  return `${REPORTS_INDEX_PATH}?${params.toString()}`;
};

export const getProjectReportsTabUrl = (projectUuid: string, reportType: ReportTypeOption, period?: ReportPeriod) =>
  appendQueryParams(`/project/${projectUuid}`, {
    tab: "reports",
    reportType,
    dueMonth: period?.month,
    dueYear: period?.year
  });

type ReportEntityForIndex = {
  projectUuid?: string | null;
  siteUuid?: string | null;
  nurseryUuid?: string | null;
};

export const getReportsIndexUrlForEntity = (
  tab: ReportsIndexTab,
  entity: ReportEntityForIndex,
  source?: ReportsIndexSource
) => {
  if (source === "site" && entity.siteUuid != null) {
    return getReportsIndexUrl("site", entity.siteUuid, { tab });
  }
  if (source === "nursery" && entity.nurseryUuid != null) {
    return getReportsIndexUrl("nursery", entity.nurseryUuid, { tab });
  }
  if (entity.projectUuid != null) {
    return getReportsIndexUrl("project", entity.projectUuid, { tab });
  }
  return undefined;
};

export const getReportsIndexHrefFromQuery = (from: ParsedUrlQuery["from"], fallback?: string) => {
  const value = typeof from === "string" ? from : undefined;
  return isReportsIndexPath(value) ? value : fallback;
};

export const withReportsIndexReturn = (href: string, indexHref?: string) =>
  appendQueryParams(href, { from: indexHref });

export type ReportProfileOrigin = {
  source: ReportsIndexSource;
  uuid: string;
};

const REPORT_ORIGIN_QUERY_KEYS = ["from", "profile", "profileUuid", "origin"] as const;

export const getReportProfileOriginFromQuery = (
  profile: ParsedUrlQuery["profile"],
  profileUuid: ParsedUrlQuery["profileUuid"]
): ReportProfileOrigin | undefined => {
  if (typeof profile !== "string" || !isReportsIndexSource(profile)) return undefined;
  if (typeof profileUuid !== "string" || profileUuid === "") return undefined;
  return { source: profile, uuid: profileUuid };
};

export const getReportViewHref = (
  report: Pick<ReportIndexItem, "type" | "id">,
  indexHref?: string,
  profileOrigin?: ReportProfileOrigin & { contextOrigin?: string }
) => {
  const href = `/reports/${report.type}/${report.id}`;
  if (profileOrigin == null) {
    const params: Record<string, string | undefined> = { origin: "reports" };
    if (indexHref) params.from = indexHref;
    return appendQueryParams(href, params);
  }
  const params: Record<string, string | undefined> = {
    profile: profileOrigin.source,
    profileUuid: profileOrigin.uuid
  };
  if (profileOrigin.contextOrigin) {
    params.origin = profileOrigin.contextOrigin;
  }
  return appendQueryParams(href, params);
};

/** Carries the origin params (`from`, `profile`, `profileUuid`) of the current report page over to `href`. */
export const withReportOrigin = (href: string, query: ParsedUrlQuery) => {
  const params: Record<string, string | undefined> = {};
  for (const key of REPORT_ORIGIN_QUERY_KEYS) {
    const value = query[key];
    params[key] = typeof value === "string" ? value : undefined;
  }
  return appendQueryParams(href, params);
};

// The update request status has its own "Updates" column, so the status column only shows the report status.
export const resolveReportsIndexStatus = (report: { status: string | null }): TagSubmissionState =>
  mapStatusToTagStateEntity(report.status)?.type ?? "draft";

const getReportActionStatus = (report: ReportIndexItem): TagSubmissionState =>
  report.updateRequestStatus != null && SUBMITTED_UPDATE_REQUEST_STATUSES.has(report.updateRequestStatus)
    ? report.updateRequestStatus
    : report.status;

export const REPORTS_NEEDS_ACTION_STATUSES = ["due", "draft", "information-required"] as const;

export const REPORTS_INDEX_ATTENTION_STATUSES: ReadonlySet<TagSubmissionState> = new Set(REPORTS_NEEDS_ACTION_STATUSES);

const REPORTS_INDEX_COMPLETE_STATUSES: ReadonlySet<TagSubmissionState> = new Set(["approved"]);

type ReportWithUpdateStatus = {
  status: TagSubmissionState;
  updateRequestStatus?: EntityUpdateStatusValue | null;
};

// The update request status only takes over while the report itself is approved ("Editing: ..." rows).
// A draft update is still being edited, so the report keeps counting as approved.
const getEffectiveStatus = ({ status, updateRequestStatus }: ReportWithUpdateStatus): TagSubmissionState =>
  status === "approved" && updateRequestStatus != null && updateRequestStatus !== "draft"
    ? updateRequestStatus
    : status;

export const isReportRequiringAttention = (report: ReportWithUpdateStatus) =>
  REPORTS_INDEX_ATTENTION_STATUSES.has(getEffectiveStatus(report));

export const isReportsNeedsActionSelection = (statuses: string[], updateStatuses: string[]) =>
  isNeedsActionSelection(REPORTS_NEEDS_ACTION_STATUSES, statuses, updateStatuses);

/**
 * Whether the report matches the ticked "Needs Action" filters. Approved only matches the approved reports with an
 * "Information Required" update, and the update status doesn't filter the other statuses.
 */
export const matchesNeedsActionSelection = (report: ReportWithUpdateStatus, statuses: string[]) =>
  statuses.includes(report.status) &&
  (report.status !== "approved" || report.updateRequestStatus === NEEDS_ACTION_UPDATE_STATUSES[0]);

const NEEDS_ACTION_FILTER_STATUSES: TagSubmissionState[] = [...REPORTS_NEEDS_ACTION_STATUSES, "approved"];

/** Every filter "Needs Action" can tick, for links made before knowing which statuses the reports are in. */
const NEEDS_ACTION_FILTERS: ReportFilterState = {
  ...EMPTY_REPORT_FILTERS,
  statuses: NEEDS_ACTION_FILTER_STATUSES,
  updateStatuses: [...NEEDS_ACTION_UPDATE_STATUSES]
};

/** The Reports tab of a project, with "Needs Action" on and filtered to the reporting period. */
export const getProjectNeedsActionReportsUrl = (projectUuid: string, period?: ReportPeriod) =>
  appendQueryParams(`/project/${projectUuid}`, {
    tab: "reports",
    ...toReportFilterUrl({
      ...NEEDS_ACTION_FILTERS,
      dueMonth: period?.month ?? "",
      dueYear: period?.year ?? ""
    })
  });

export const ALL_REPORTS_URL = appendQueryParams(REPORTS_INDEX_PATH, { view: ALL_PROJECTS_VIEW_VALUE });

/** The reports index for all the projects, with "Needs Action" on. */
export const ALL_NEEDS_ACTION_REPORTS_URL = appendQueryParams(ALL_REPORTS_URL, toReportFilterUrl(NEEDS_ACTION_FILTERS));

export const getNeedsActionSummary = (reports: ReportWithUpdateStatus[]): NeedsActionSummary => {
  // An approved report that needs action has an "Information Required" update.
  const statuses = reports.filter(isReportRequiringAttention).map(({ status }) => status);
  const hasApproved = statuses.includes("approved");
  return {
    count: statuses.length,
    statuses: NEEDS_ACTION_FILTER_STATUSES.filter(status => statuses.includes(status)),
    updateStatuses: hasApproved ? [...NEEDS_ACTION_UPDATE_STATUSES] : []
  };
};

export const combineNeedsActionSummaries = (...summaries: NeedsActionSummary[]): NeedsActionSummary => ({
  count: sumBy(summaries, "count"),
  statuses: NEEDS_ACTION_FILTER_STATUSES.filter(status => summaries.some(({ statuses }) => statuses.includes(status))),
  updateStatuses: NEEDS_ACTION_UPDATE_STATUSES.filter(status =>
    summaries.some(({ updateStatuses }) => updateStatuses.includes(status))
  )
});

export const getReportsRequiringAttention = (reports: ReportWithUpdateStatus[]) =>
  reports.filter(isReportRequiringAttention).length;

export const areAllReportsComplete = (reports: Array<{ status: TagSubmissionState }>) =>
  reports.length > 0 && reports.every(report => REPORTS_INDEX_COMPLETE_STATUSES.has(report.status));

export type ReportingPeriodDueDateType = Extract<FeedbackTagProps["type"], "info-white" | "info-grey" | "error">;

export const isReportingPeriodDueDatePast = (dueAt: string) => {
  const due = new Date(dueAt);
  const now = new Date();
  const dueDay = Date.UTC(due.getUTCFullYear(), due.getUTCMonth(), due.getUTCDate());
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  return dueDay < today;
};

// Pending approval only needs action from an admin, so it only counts as overdue for admins.
const REPORTS_INDEX_ADMIN_ATTENTION_STATUSES: ReadonlySet<TagSubmissionState> = new Set([
  ...REPORTS_INDEX_ATTENTION_STATUSES,
  "pending-approval"
]);

/**
 * Sub-level reporting period date tag:
 * - future/today due date → info-white
 * - past due date, reports pending the user's attention → error (overdue)
 * - past due date, nothing pending the user's attention → info-grey
 */
export const getReportingPeriodDueDateType = (
  dueAt: string | null | undefined,
  reports: ReportWithUpdateStatus[],
  isAdmin: boolean
): ReportingPeriodDueDateType | undefined => {
  if (dueAt == null) return undefined;
  if (!isReportingPeriodDueDatePast(dueAt)) return "info-white";
  const attentionStatuses = isAdmin ? REPORTS_INDEX_ADMIN_ATTENTION_STATUSES : REPORTS_INDEX_ATTENTION_STATUSES;
  return reports.some(report => attentionStatuses.has(getEffectiveStatus(report))) ? "error" : "info-grey";
};

export type ReportingPeriodAnalyticsStatus = "open" | "overdue";

export const getReportingPeriodAnalyticsStatus = (
  dueAt: string | null | undefined,
  reports: ReportWithUpdateStatus[],
  isAdmin: boolean
): ReportingPeriodAnalyticsStatus =>
  getReportingPeriodDueDateType(dueAt, reports, isAdmin) === "error" ? "overdue" : "open";

export const getReportStatusCounts = (reports: ReportWithUpdateStatus[]) =>
  reports.reduce(
    (result, report) => {
      const status = getEffectiveStatus(report);
      if (status === "due") result.due += 1;
      if (status === "draft") result.draft += 1;
      if (status === "information-required") result.informationRequired += 1;
      return result;
    },
    { due: 0, draft: 0, informationRequired: 0 }
  );

const hasOpenChangeRequestDraft = (report: ReportIndexItem) => report.updateRequestStatus === "draft";

export const isReportEditable = (report: ReportIndexItem) => getReportActionStatus(report) !== "pending-approval";

export const getEditDisabledTooltip = (reports: ReportIndexItem[], t: Translate): string | undefined => {
  if (reports.length !== 1 || isReportEditable(reports[0])) return undefined;

  return reports[0].nothingToReport
    ? t("This report has already been marked as “Nothing to Report” and submitted for review.")
    : t("This report has already been submitted for review.");
};

export const isReportCompleteEnoughToSubmit = (report: ReportIndexItem) => {
  if (report.nothingToReport && NOTHING_TO_REPORT_TYPES.has(report.type)) return true;
  if (report.completion == null) return report.status !== "due";
  return report.completion === 100;
};

export const isReportSubmittable = (report: ReportIndexItem) => {
  if (hasOpenChangeRequestDraft(report)) return false;
  const markedNothingToReportDue =
    report.status === "due" && report.nothingToReport && NOTHING_TO_REPORT_TYPES.has(report.type);
  if (!SUBMITTABLE_STATUSES.has(getReportActionStatus(report)) && !markedNothingToReportDue) return false;
  return isReportCompleteEnoughToSubmit(report);
};

export type ReportSubmitBlockingReason =
  | "approved"
  | "pending-approval"
  | "changes-unresolved"
  | "incomplete"
  | "ineligible";

export const getReportSubmitBlockingReason = (report: ReportIndexItem): ReportSubmitBlockingReason | null => {
  if (isReportSubmittable(report)) return null;
  const status = getReportActionStatus(report);
  if (status === "approved") return "approved";
  if (status === "pending-approval") return "pending-approval";
  if (status === "information-required" && hasOpenChangeRequestDraft(report)) return "changes-unresolved";
  if (SUBMITTABLE_STATUSES.has(status) && !isReportCompleteEnoughToSubmit(report)) {
    return "incomplete";
  }
  return "ineligible";
};

type Translate = (message: string) => string;

export const getSubmitDisabledTooltip = (reports: ReportIndexItem[], t: Translate): string | undefined => {
  if (reports.length === 0 || reports.every(isReportSubmittable)) return undefined;

  if (reports.length === 1) {
    switch (getReportSubmitBlockingReason(reports[0])) {
      case "approved":
        return t("This report has already been approved.");
      case "pending-approval":
        return reports[0].nothingToReport
          ? t("This report has already been submitted as “Nothing to Report”")
          : t("This report has already been submitted for review.");
      case "changes-unresolved":
        return t(
          "This report has been returned for more information. Please resolve the requested changes before submitting"
        );
      case "incomplete":
        return t("One or more selected reports are incomplete. Please complete the required fields before submitting.");
      default:
        return t(
          "One or more selected reports can’t be submitted because they are incomplete, already submitted for review or approved."
        );
    }
  }

  return t(
    "One or more selected reports can’t be submitted because they are incomplete, already submitted for review or approved."
  );
};

export const isReportNothingToReportEligible = (report: ReportIndexItem) => {
  if (report.nothingToReport) return false;
  if (!NOTHING_TO_REPORT_TYPES.has(report.type)) return false;
  return NOTHING_TO_REPORT_STATUSES.has(report.status);
};

export type ReportNothingToReportBlockingReason =
  | "already-nothing-to-report"
  | "approved"
  | "pending-approval"
  | "information-required"
  | "ineligible";

export const getReportNothingToReportBlockingReason = (
  report: ReportIndexItem
): ReportNothingToReportBlockingReason | null => {
  if (isReportNothingToReportEligible(report)) return null;
  if (report.nothingToReport) return "already-nothing-to-report";
  if (report.status === "approved") return "approved";
  if (report.status === "pending-approval") return "pending-approval";
  if (report.status === "information-required") return "information-required";
  return "ineligible";
};

export const getNothingToReportDisabledTooltip = (reports: ReportIndexItem[], t: Translate): string | undefined => {
  if (reports.length === 0 || reports.every(isReportNothingToReportEligible)) return undefined;

  if (reports.length === 1) {
    switch (getReportNothingToReportBlockingReason(reports[0])) {
      case "already-nothing-to-report":
        return t("This report has already been submitted as “Nothing to Report”");
      case "pending-approval":
        return t("This report has already been submitted for review.");
      case "information-required":
        return t("This report has already been returned for more information");
      case "approved":
        return t("This report has already been approved.");
      default:
        return t(
          "One or more selected reports can’t be marked as “Nothing to Report” because they are already submitted for review or approved."
        );
    }
  }

  return t(
    "One or more selected reports can’t be marked as “Nothing to Report” because they are already submitted for review or approved."
  );
};

export const groupReportUuidsByEntity = (reports: ReportIndexItem[]): Partial<Record<ReportsIndexEntity, string[]>> =>
  reports.reduce<Partial<Record<ReportsIndexEntity, string[]>>>((grouped, report) => {
    const entity = REPORT_INDEX_TYPE_TO_ENTITY[report.type];
    grouped[entity] = [...(grouped[entity] ?? []), report.id];
    return grouped;
  }, {});

const REPORT_STATUS_SORT_ORDER: Record<string, number> = {
  due: 0,
  draft: 1,
  "pending-approval": 2,
  "pending-approval-neutral": 2,
  "information-required": 3,
  "nothing-reported": 4,
  approved: 5
};

const REPORT_TYPE_SORT_ORDER: Record<string, number> = {
  "project-report": 0,
  "site-report": 1,
  "nursery-report": 2
};

export const getReportStatusSortValue = (status: string) => REPORT_STATUS_SORT_ORDER[status] ?? Number.MAX_SAFE_INTEGER;

export const getReportTypeSortValue = (type: string) => REPORT_TYPE_SORT_ORDER[type] ?? Number.MAX_SAFE_INTEGER;

const REPORTS_INDEX_RESTORE_KEY = "terramatch.reportsIndex.restore";

export type ReportsIndexRestoreState = {
  indexHref: string;
  reportId: string;
  // Allows the "All Projects" view to open the report's project before its reports are loaded.
  projectUuid?: string;
};

export type ProgressReportRestoreLocation = {
  sectionId: string;
  periodId: string;
};

export type AdditionalReportRestoreLocation = {
  sectionId: string;
  groupId: string;
};

const isRestoreState = (value: unknown): value is ReportsIndexRestoreState => {
  if (value == null || typeof value !== "object") return false;
  const candidate = value as ReportsIndexRestoreState;
  return typeof candidate.indexHref === "string" && typeof candidate.reportId === "string";
};

export const rememberReportsIndexPosition = (indexHref: string | undefined, reportId: string, projectUuid?: string) => {
  if (typeof window === "undefined" || indexHref == null || indexHref === "") return;
  const state: ReportsIndexRestoreState = { indexHref, reportId, projectUuid };
  sessionStorage.setItem(REPORTS_INDEX_RESTORE_KEY, JSON.stringify(state));
};

export const readReportsIndexRestore = (indexHref: string): ReportsIndexRestoreState | null => {
  if (typeof window === "undefined" || indexHref === "") return null;
  const raw = sessionStorage.getItem(REPORTS_INDEX_RESTORE_KEY);
  if (raw == null) return null;

  try {
    const parsed: unknown = JSON.parse(raw);
    if (!isRestoreState(parsed) || parsed.indexHref !== indexHref) return null;
    return parsed;
  } catch {
    return null;
  }
};

export const clearReportsIndexRestore = () => {
  if (typeof window === "undefined") return;
  sessionStorage.removeItem(REPORTS_INDEX_RESTORE_KEY);
};

export const findProgressReportLocation = (
  sections: ReportsIndexProjectSection[],
  reportId: string
): ProgressReportRestoreLocation | null => {
  for (const section of sections) {
    for (const period of section.periods) {
      if (period.reports.some(report => report.id === reportId)) {
        return { sectionId: section.id, periodId: period.id };
      }
    }
  }
  return null;
};

export const collectAdditionalReports = (section: AdditionalReportsEntitySection): AdditionalReport[] => [
  ...section.groups.flatMap(group => group.reports),
  ...(section.children ?? []).flatMap(collectAdditionalReports)
];

export const getFinancialReportSearchTerms = (sections: AdditionalReportsEntitySection[]) => ({
  organisations: uniq(sections.flatMap(({ name }) => (name == null ? [] : [name]))).sort((a, b) => a.localeCompare(b)),
  years: uniq(sections.flatMap(collectAdditionalReports).flatMap(({ year }) => (year == null ? [] : [year]))).sort(
    (a, b) => Number(b) - Number(a)
  )
});

export const findAdditionalReportLocation = (
  sections: AdditionalReportsEntitySection[],
  reportId: string
): AdditionalReportRestoreLocation | null => {
  for (const section of sections) {
    for (const group of section.groups) {
      if (group.reports.some(report => report.id === reportId)) {
        return { sectionId: section.id, groupId: group.id };
      }
    }
    const nested = findAdditionalReportLocation(section.children ?? [], reportId);
    if (nested != null) return nested;
  }
  return null;
};

const TREE_SPECIES_UPLOAD_STATUSES: ReadonlySet<TagSubmissionState> = new Set(["due", "draft"]);

export const getTreeSpeciesUploadPeriods = (
  sections: ReportsIndexProjectSection[],
  projectUuid: string
): TreeSpeciesUploadPeriod[] =>
  (sections.find(({ id }) => id === projectUuid)?.periods ?? []).flatMap(
    ({ taskUuid, dueAt, frameworkKey, reports }) => {
      const siteReportUuids = reports
        .filter(({ type, status }) => type === "site-report" && TREE_SPECIES_UPLOAD_STATUSES.has(status))
        .map(({ id }) => id);
      return taskUuid == null || siteReportUuids.length === 0
        ? []
        : [{ taskUuid, dueAt, frameworkKey, siteReportUuids }];
    }
  );
