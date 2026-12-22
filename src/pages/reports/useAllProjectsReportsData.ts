import { useEffect, useMemo, useState } from "react";

import { getNeedsActionStatuses, NeedsActionSummary } from "@/components/extensive/EntityIndex/needsAction";
import { projectReportsMetaIndexConnection, useReportCounts } from "@/connections/Entity";
import { ReportsFilterValues } from "@/context/reports.provider";
import { ReportCountsGetQueryParams } from "@/generated/v3/entityService/entityServiceComponents";
import { useInfinitePages } from "@/hooks/useConnection";
import { useDebounce } from "@/hooks/useDebounce";

import { isProgressReportType } from "./components/reportFilter.constants";
import { isReportsNeedsActionSelection, REPORT_INDEX_TYPE_TO_ENTITY } from "./reportIndex.utils";
import { getDueDateQuery, getDueReportingPeriod } from "./reportPeriodFilter";

const PROJECTS_PAGE_SIZE = 20;

type ReportStatus = NonNullable<ReportCountsGetQueryParams["statuses"]>[number];
const REPORT_STATUSES: string[] = [
  "approved",
  "draft",
  "due",
  "information-required",
  "pending-approval"
] satisfies ReportStatus[];
const isReportStatus = (status: string): status is ReportStatus => REPORT_STATUSES.includes(status);

type UpdateRequestStatus = NonNullable<ReportCountsGetQueryParams["updateRequestStatuses"]>[number];
const UPDATE_REQUEST_STATUSES: string[] = [
  "approved",
  "draft",
  "information-required",
  "pending-approval"
] satisfies UpdateRequestStatus[];
const isUpdateRequestStatus = (status: string): status is UpdateRequestStatus =>
  UPDATE_REQUEST_STATUSES.includes(status);

type ReportType = NonNullable<ReportCountsGetQueryParams["reportTypes"]>[number];
// Disturbance, SRP and financial reports are listed in the Additional Reports tab, so they are never counted here.
const PROGRESS_REPORT_TYPES: ReportType[] = ["nurseryReports", "projectReports", "siteReports"];

const toReportsQuery = ({
  reportTypes,
  statuses,
  updateStatuses,
  dueDateFrom,
  dueDateTo,
  dueMonth,
  dueYear
}: ReportsFilterValues): ReportCountsGetQueryParams => {
  const needsAction = isReportsNeedsActionSelection(statuses, updateStatuses);
  const selectedStatuses = needsAction ? getNeedsActionStatuses(statuses, updateStatuses) : statuses;
  return {
    reportTypes: reportTypes.some(isProgressReportType)
      ? reportTypes.filter(isProgressReportType).map(type => REPORT_INDEX_TYPE_TO_ENTITY[type])
      : PROGRESS_REPORT_TYPES,
    statuses: selectedStatuses.length === 0 ? undefined : selectedStatuses.filter(isReportStatus),
    // While "Needs Action" is on, its update status only applies to the approved reports.
    needsAction: needsAction ? true : undefined,
    updateRequestStatuses: updateStatuses.length === 0 ? undefined : updateStatuses.filter(isUpdateRequestStatus),
    dueDateFrom: dueDateFrom === "" ? undefined : dueDateFrom,
    dueDateTo: dueDateTo === "" ? undefined : dueDateTo,
    ...getDueDateQuery(dueMonth, dueYear)
  };
};

type AllProjectsReportsDataArgs = {
  query: string;
  filters: ReportsFilterValues;
  enabled: boolean;
};

/**
 * Loads the per-project report meta (a page at a time, for infinite scroll) and the total report
 * count for the "All Projects" view. The reports themselves are only loaded (via
 * useReportsIndexData) once a given project is opened.
 */
export const useAllProjectsReportsData = ({ query, filters, enabled }: AllProjectsReportsDataArgs) => {
  const [search, setSearch] = useState("");
  const updateSearch = useDebounce(setSearch);
  useEffect(() => updateSearch(query.trim()), [query, updateSearch]);

  const reportsQuery = useMemo(
    () => ({ ...toReportsQuery(filters), search: search === "" ? undefined : search }),
    [filters, search]
  );
  const {
    loaded: metasLoaded,
    data: metas,
    loadFailure: metaFailure,
    hasMore,
    loadingMore,
    loadMore
  } = useInfinitePages(projectReportsMetaIndexConnection, { filter: reportsQuery, enabled }, PROJECTS_PAGE_SIZE);
  const [reportCountsLoaded, { data: loadedReportCounts }] = useReportCounts(reportsQuery, enabled);
  // What the "Needs Action" quick filter matches with the current search and filters, other than the statuses.
  const needsActionQuery = useMemo(
    () => ({ ...reportsQuery, statuses: undefined, updateRequestStatuses: undefined, needsAction: true }),
    [reportsQuery]
  );
  const [, { data: loadedNeedsActionCounts }] = useReportCounts(needsActionQuery, enabled);
  // Keep showing the last counts while they're refetched (e.g. after a bulk action).
  const [lastReportCounts, setLastReportCounts] = useState(loadedReportCounts);
  useEffect(() => {
    if (loadedReportCounts != null) setLastReportCounts(loadedReportCounts);
  }, [loadedReportCounts]);
  const reportCounts = loadedReportCounts ?? lastReportCounts;
  const [lastNeedsActionCounts, setLastNeedsActionCounts] = useState(loadedNeedsActionCounts);
  useEffect(() => {
    if (loadedNeedsActionCounts != null) setLastNeedsActionCounts(loadedNeedsActionCounts);
  }, [loadedNeedsActionCounts]);
  const needsActionCounts = loadedNeedsActionCounts ?? lastNeedsActionCounts;
  const needsAction = useMemo<NeedsActionSummary>(
    () => ({
      count: needsActionCounts?.totalReports ?? 0,
      statuses: needsActionCounts?.needsActionStatuses ?? [],
      updateStatuses: needsActionCounts?.needsActionUpdateRequestStatuses ?? []
    }),
    [needsActionCounts]
  );
  const reportingPeriods = useMemo(
    () => (reportCounts?.reportingPeriods ?? []).map(getDueReportingPeriod),
    [reportCounts?.reportingPeriods]
  );

  return {
    loading: !metasLoaded,
    metas,
    error: metaFailure != null,
    hasMore,
    loadingMore,
    loadMore,
    reportCount: reportCounts?.totalReports ?? 0,
    // The last count stays in reportCount while the count for the current search and filters loads, including while
    // the typed search waits to reach the request.
    reportCountLoading: !reportCountsLoaded || search !== query.trim(),
    needsAction,
    reportingPeriods
  };
};
