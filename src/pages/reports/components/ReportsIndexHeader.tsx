import { Box, Flex } from "@chakra-ui/react";
import { useT } from "@transifex/react";
import classNames from "classnames";
import { uniqBy } from "lodash";
import { FC, useCallback, useEffect, useMemo, useRef, useState } from "react";

import type { NeedsActionSummary } from "@/components/extensive/EntityIndex/needsAction";
import { useEntityFuzzySearch } from "@/connections/EntityFuzzySearch";
import { useReportingFramework } from "@/connections/ReportingFramework";
import { getReportStatusOptions, getUpdateStatusFilterOptions } from "@/constants/options/status";
import { useReportsContext, useReportsTabFilters } from "@/context/reports.provider";
import { useDate } from "@/hooks/useDate";
import { useDebounce } from "@/hooks/useDebounce";
import { useReportsIndexAnalytics } from "@/hooks/useReportsIndexAnalytics";
import { useSearchTracking } from "@/hooks/useSearchTracking";
import Button from "@/redesignComponents/actions/Buttons/Button/Button";
import Tooltip from "@/redesignComponents/actions/Tooltip/Tooltip";
import PageHeader from "@/redesignComponents/content/headers/PageHeaders/PageHeader";
import HighLevelSelector from "@/redesignComponents/Forms/Inputs/HighLevelSelector/HighLevelSelector";
import type { HighLevelSelectorItem } from "@/redesignComponents/Forms/Inputs/HighLevelSelector/HighLevelSelector.types";
import { PlusIcon, ReportsIcon } from "@/redesignComponents/foundations/Icons";
import TabBar from "@/redesignComponents/navigation/TabBar/TabBar";
import Toolbar from "@/redesignComponents/navigation/Toolbar/Toolbar";
import type { ListItemProps, SelectedFilter } from "@/redesignComponents/navigation/Toolbar/ToolBar.type";
import ToolbarObject from "@/redesignComponents/navigation/Toolbar/ToolbarObject";
import ToolbarTable from "@/redesignComponents/navigation/Toolbar/ToolbarTable/ToolbarTable";
import { useRouter } from "@/router/useRouter";
import { FilterChangeSource, getNeedsActionChange } from "@/utils/analytics/needsActionTracking";
import { IndexFilterValues, trackIndexSearchUsed } from "@/utils/analytics/reportsIndexAnalytics";

import type { TreeSpeciesUploadPeriod } from "../reportIndex.types";
import {
  ALL_PROJECTS_VIEW_VALUE,
  getReportsIndexUrl,
  isReportsIndexTab,
  isReportsNeedsActionSelection,
  REPORTS_INDEX_TABS,
  withReportsIndexReturn
} from "../reportIndex.utils";
import { ReportPeriodOptions } from "../reportPeriodFilter";
import {
  clearReportPeriodFilters,
  EMPTY_REPORT_FILTERS,
  formatReportPeriodLabel,
  getFiltersForReportsTab,
  getInitialReportFilters,
  getReportPeriodControl,
  getReportTypeLabels,
  hasReportTypeFilter,
  ReportFilterState,
  ReportTypeOption
} from "./reportFilter.constants";
import ReportsFilterDrawer from "./ReportsFilterDrawer";
import AddTreeSpeciesAction, { REPORT_ACTION_DISABLED_CLASS } from "./TreeSpeciesUpload/AddTreeSpeciesAction";

type ReportsIndexHeaderProps = {
  activeTab: string;
  source: "project" | "site" | "nursery";
  sourceUuid?: string;
  projectUuid: string;
  projectFrameworkKey: string | null;
  reportCount: number;
  /** True while the reports for the current search and filters are loading, so `reportCount` isn't final yet. */
  loading: boolean;
  /** The reports in view that need action, with the current search and filters other than the statuses. */
  needsAction: NeedsActionSummary;
  viewValue: string;
  viewItems: HighLevelSelectorItem[];
  periodOptions: ReportPeriodOptions;
  onTabChange: (tab: string) => void;
  onViewChange: (value: string) => void;
  /** Omit to hide the search box, e.g. on a single site / nursery profile where searching adds nothing. */
  onQueryChange?: (query: string) => void;
  indexHref: string;
  entityProfile?: boolean;
  availableReportTypes?: ReportTypeOption[];
  showSearchInput?: boolean;
  isAllProjectsView?: boolean;
  showViewSelector?: boolean;
  showFinancialTab?: boolean;
  treeSpeciesUploadPeriods?: TreeSpeciesUploadPeriod[];
  searchSuggestions?: ListItemProps[];
};

type DisturbanceReportActionProps = {
  frameworkKey: string | null;
  isAllProjectsView: boolean;
  onClick: () => void;
};

const DisturbanceReportAction: FC<DisturbanceReportActionProps> = ({ frameworkKey, isAllProjectsView, onClick }) => {
  const t = useT();
  const [, { data: reportingFramework }] = useReportingFramework({ frameworkKey: frameworkKey ?? undefined });
  const hasForm = reportingFramework?.disturbanceReportFormUuid != null;
  const disabled = isAllProjectsView || !hasForm;

  let disabledMessage: string | undefined;
  if (isAllProjectsView) {
    disabledMessage = t(
      "You're viewing more than one project. Please select one project in “View” to add a disturbance report"
    );
  } else if (reportingFramework != null && !hasForm) {
    disabledMessage = t("This project's reporting framework doesn't have a disturbance report form yet.");
  }

  const button = (
    <Button
      className={classNames(REPORT_ACTION_DISABLED_CLASS, { "pointer-events-none": disabledMessage != null })}
      size="small"
      leftIcon={<PlusIcon boxSize="0.625rem" />}
      disabled={disabled}
      onClick={onClick}
    >
      {t("Add Disturbance Report")}
    </Button>
  );

  if (disabledMessage == null) return button;

  return (
    <Tooltip content={disabledMessage} position="top">
      <Flex as="span" className="cursor-not-allowed">
        {button}
      </Flex>
    </Tooltip>
  );
};

const joinSorted = (values: string[]) => [...values].sort().join(",");

const toIndexFilterValues = (
  filters: ReportFilterState,
  format: ReturnType<typeof useDate>["format"]
): IndexFilterValues => ({
  report_type: joinSorted(filters.reportTypes),
  status: joinSorted(filters.statuses),
  change_request_status: joinSorted(filters.updateStatuses),
  due_date: formatReportPeriodLabel(filters, format) ?? ""
});

const ReportsIndexHeader: FC<ReportsIndexHeaderProps> = ({
  activeTab,
  source,
  sourceUuid,
  projectUuid,
  projectFrameworkKey,
  reportCount,
  loading,
  needsAction,
  viewValue,
  viewItems,
  periodOptions,
  onTabChange,
  onViewChange,
  onQueryChange,
  indexHref,
  entityProfile = false,
  availableReportTypes,
  showSearchInput = false,
  isAllProjectsView = false,
  showViewSelector = true,
  showFinancialTab = false,
  treeSpeciesUploadPeriods,
  searchSuggestions
}) => {
  const t = useT();
  const router = useRouter();
  const { format } = useDate();
  const { setFiltersByTab } = useReportsContext();
  const { filters, setFilters } = useReportsTabFilters(activeTab);
  const { trackFiltersChanged, trackDisturbanceReportClicked } = useReportsIndexAnalytics();

  const reportTypeFromQuery = typeof router.query.reportType === "string" ? router.query.reportType : undefined;
  const dueMonthFromQuery = typeof router.query.dueMonth === "string" ? router.query.dueMonth : undefined;
  const dueYearFromQuery = typeof router.query.dueYear === "string" ? router.query.dueYear : undefined;

  const [isFilterDrawerOpen, setIsFilterDrawerOpen] = useState(false);

  // Progress reports get suggestions on every project and on the project tab. Additional reports (SRP, disturbance,
  // financial) get them on the All projects view only.
  const isAdditionalTab = activeTab === "additional-reports";
  const suggestionsEnabled =
    source === "project" &&
    (isAdditionalTab
      ? viewValue === ALL_PROJECTS_VIEW_VALUE
      : (viewValue === ALL_PROJECTS_VIEW_VALUE || viewValue === "project") && activeTab === "progress-reports");
  const suggestionProjectUuid = viewValue === ALL_PROJECTS_VIEW_VALUE ? undefined : projectUuid;
  const [suggestionQuery, setSuggestionQuery] = useState("");
  const debouncedSetSuggestionQuery = useDebounce(setSuggestionQuery);
  // One request covers each tab's reports: progress reports (project, site and nursery) or additional reports.
  const [, { data: reportResults }] = useEntityFuzzySearch({
    entity: isAdditionalTab ? "additionalReports" : "reports",
    search: suggestionQuery,
    projectUuid: suggestionProjectUuid,
    enabled: suggestionsEnabled
  });
  // Several reports can belong to the same site or nursery, and they show the same name. One suggestion per name is
  // enough: picking it filters the table by that name.
  const suggestionOptions = useMemo<ListItemProps[]>(
    () =>
      uniqBy(
        (reportResults ?? []).flatMap(({ uuid, name }) => (name == null ? [] : [{ id: uuid, label: name }])),
        "label"
      ),
    [reportResults]
  );
  const hasSuggestions = suggestionsEnabled || searchSuggestions != null;
  const localSuggestionOptions = useMemo<ListItemProps[]>(() => {
    const query = suggestionQuery.trim().toLocaleLowerCase();
    if (searchSuggestions == null || query === "") return [];
    return searchSuggestions.filter(({ label }) => label.toLocaleLowerCase().includes(query));
  }, [searchSuggestions, suggestionQuery]);

  const trackSearchUsed = useCallback(
    (resultCount: number) =>
      trackIndexSearchUsed({ searchScope: isAdditionalTab ? "project" : "profile_name", resultCount }),
    [isAdditionalTab]
  );
  const { trackSearchQueryChanged, trackSearchSubmitted } = useSearchTracking(trackSearchUsed, {
    resultCount: reportCount,
    loading
  });

  const handleQueryChange = useCallback(
    (query: string) => {
      onQueryChange?.(query);
      trackSearchQueryChanged(query);
    },
    [onQueryChange, trackSearchQueryChanged]
  );

  // The search clears its input right after a pick, which reports an empty query. That query is only an echo of
  // the pick, so it must not undo the filter the pick applied.
  const ignoreClearAfterPickRef = useRef(false);
  const handleSearchQueryChange = useCallback(
    (query: string) => {
      if (query === "" && ignoreClearAfterPickRef.current) {
        ignoreClearAfterPickRef.current = false;
        return;
      }
      ignoreClearAfterPickRef.current = false;
      if (!hasSuggestions || query.trim() === "") handleQueryChange(query);
      if (hasSuggestions) debouncedSetSuggestionQuery(query);
    },
    [handleQueryChange, debouncedSetSuggestionQuery, hasSuggestions]
  );
  const handleSuggestionSelect = useCallback(
    (option: ListItemProps) => {
      ignoreClearAfterPickRef.current = true;
      onQueryChange?.(option.label);
      trackSearchSubmitted(option.label);
    },
    [onQueryChange, trackSearchSubmitted]
  );
  const selectedFilters = useMemo(
    () => (entityProfile ? filters : getFiltersForReportsTab(filters, activeTab)),
    [activeTab, entityProfile, filters]
  );
  const statusOptions = useMemo(() => getReportStatusOptions(t), [t]);
  const updateStatusOptions = useMemo(() => getUpdateStatusFilterOptions(t), [t]);

  const needsActionActive = isReportsNeedsActionSelection(selectedFilters.statuses, selectedFilters.updateStatuses);

  // Every filter change the user makes (drawer Apply, chip removal, Clear all) goes through here. The
  // filters the page sets up itself call setFilters directly, so they aren't reported as filter usage.
  const updateActiveFilters = useCallback(
    (next: ReportFilterState, changeSource: FilterChangeSource = "filters") => {
      const nextSelected = entityProfile ? next : getFiltersForReportsTab(next, activeTab);
      trackFiltersChanged({
        previous: toIndexFilterValues(selectedFilters, format),
        next: toIndexFilterValues(nextSelected, format),
        dateDimension:
          getReportPeriodControl(activeTab, next.reportTypes) === "date-range" ? "disturbance_date" : "due_date",
        clearedAll: changeSource === "clearAll",
        needsAction: getNeedsActionChange(changeSource, needsActionActive)
      });
      setFilters(next);
    },
    [activeTab, entityProfile, format, needsActionActive, selectedFilters, setFilters, trackFiltersChanged]
  );

  const initialFiltersSourceRef = useRef<string | undefined>(undefined);
  useEffect(() => {
    const filtersSource = `${source}:${sourceUuid}`;
    const periodFromQuery =
      dueMonthFromQuery == null || dueYearFromQuery == null
        ? undefined
        : { month: dueMonthFromQuery, year: dueYearFromQuery };
    if (reportTypeFromQuery == null && periodFromQuery == null && initialFiltersSourceRef.current === filtersSource) {
      return;
    }
    initialFiltersSourceRef.current = filtersSource;
    const initialFilters = getInitialReportFilters(source, reportTypeFromQuery, periodFromQuery);
    setFiltersByTab(Object.fromEntries(REPORTS_INDEX_TABS.map(tab => [tab, initialFilters])));
  }, [dueMonthFromQuery, dueYearFromQuery, reportTypeFromQuery, setFiltersByTab, source, sourceUuid]);

  // The report is only created once the user continues from the introduction, so cancelling it leaves no draft behind.
  const openDisturbanceReportIntro = useCallback(() => {
    if (projectFrameworkKey == null) return;
    trackDisturbanceReportClicked();
    void router.push(
      withReportsIndexReturn(
        `/entity/disturbance-reports/create/${projectFrameworkKey}?parent_uuid=${projectUuid}`,
        indexHref
      )
    );
  }, [indexHref, projectFrameworkKey, projectUuid, router, trackDisturbanceReportClicked]);

  const clearNeedsActionFilters = useMemo(
    () => ({ ...selectedFilters, statuses: [], updateStatuses: [] }),
    [selectedFilters]
  );

  const toggleNeedsAction = useCallback(
    () =>
      updateActiveFilters(
        needsActionActive
          ? clearNeedsActionFilters
          : { ...selectedFilters, statuses: needsAction.statuses, updateStatuses: needsAction.updateStatuses },
        "quickFilter"
      ),
    [clearNeedsActionFilters, needsAction, needsActionActive, selectedFilters, updateActiveFilters]
  );
  // While it is on, the count is what's in view; otherwise it's what turning it on would show.
  const needsActionCount = needsActionActive ? reportCount : needsAction.count;

  const activeFilterLabels = useMemo<SelectedFilter[]>(() => {
    const labels: SelectedFilter[] = [];

    if (hasReportTypeFilter(source, entityProfile, activeTab) && selectedFilters.reportTypes.length > 0) {
      labels.push({
        label: selectedFilters.reportTypes.map(type => getReportTypeLabels(t)[type]),
        category: t("Report Type"),
        onRemove: () => {
          updateActiveFilters({ ...selectedFilters, reportTypes: [] });
        }
      });
    }

    if (selectedFilters.statuses.length > 0) {
      labels.push({
        label: selectedFilters.statuses.map(status => {
          const option = statusOptions.find(item => item.value === status);
          return option?.title ?? status;
        }),
        category: t("Status"),
        onRemove: () => {
          updateActiveFilters({ ...selectedFilters, statuses: [] });
        }
      });
    }

    if (selectedFilters.updateStatuses.length > 0) {
      labels.push({
        label: selectedFilters.updateStatuses.map(
          updateStatus => updateStatusOptions.find(item => item.value === updateStatus)?.title ?? updateStatus
        ),
        category: t("Updates"),
        onRemove: () => {
          updateActiveFilters({ ...selectedFilters, updateStatuses: [] });
        }
      });
    }

    const periodLabel = formatReportPeriodLabel(selectedFilters, format);
    if (periodLabel != null) {
      const isDateRange = getReportPeriodControl(activeTab, selectedFilters.reportTypes) === "date-range";
      labels.push({
        label: periodLabel,
        category: isDateRange ? t("Due Date") : t("Time Period"),
        onRemove: () => {
          updateActiveFilters(clearReportPeriodFilters(selectedFilters));
        }
      });
    }

    return labels;
  }, [
    activeTab,
    entityProfile,
    format,
    selectedFilters,
    source,
    statusOptions,
    t,
    updateActiveFilters,
    updateStatusOptions
  ]);

  const clearFilters = useCallback(() => {
    updateActiveFilters(EMPTY_REPORT_FILTERS, "clearAll");
    // On an entity profile tab the filters are local; never navigate away to the reports index.
    if (entityProfile) return;
    if (source === "project") {
      if (router.query.reportType == null) return;
      const query = { ...router.query };
      delete query.reportType;
      void router.replace({ pathname: router.pathname, query }, undefined, { shallow: true });
      return;
    }

    void router.replace(
      getReportsIndexUrl("project", projectUuid, {
        tab: isReportsIndexTab(activeTab) ? activeTab : undefined,
        view: viewValue === ALL_PROJECTS_VIEW_VALUE ? ALL_PROJECTS_VIEW_VALUE : undefined
      })
    );
  }, [activeTab, entityProfile, projectUuid, router, source, updateActiveFilters, viewValue]);

  const toolbarBackground = entityProfile ? "!bg-theme-neutral-100" : "!bg-theme-neutral-200";

  return (
    <>
      {!entityProfile && (
        <ToolbarObject
          className="sticky top-0 z-20 !px-6"
          breadcrumbs={{
            linkRouter: router,
            links: [
              {
                icon: <ReportsIcon />,
                label: t("Reports"),
                link: "#"
              }
            ]
          }}
        />
      )}

      {!entityProfile && <PageHeader className="!bg-theme-neutral-100 !px-6" title={t("Reports")} />}
      <Box className={classNames("sticky z-10", entityProfile ? "top-[5.5625rem] mobile:top-[7.8125rem]" : "top-11")}>
        {!entityProfile && (
          <Toolbar
            className="items-end border-b border-theme-neutral-200 bg-theme-neutral-100 !px-2 pt-5 mobile:flex-col-reverse mobile:items-stretch mobile:gap-3"
            classNameContentLeft="min-w-0 mobile:flex-shrink"
            classNameContentRight="mt-[-1.25rem] mobile:mt-0 mobile:w-full mobile:flex-shrink"
            contentLeft={
              <TabBar
                key={activeTab}
                variant="transparent"
                defaultValue={activeTab}
                tabs={[
                  { value: "progress-reports", label: t("Progress Reports") },
                  { value: "additional-reports", label: t("Additional Reports") },
                  ...(showFinancialTab ? [{ value: "financial-reports", label: t("Financial Reports") }] : [])
                ]}
                onTabClick={onTabChange}
              />
            }
            contentRight={
              showViewSelector ? (
                <HighLevelSelector
                  label={t("View:")}
                  items={viewItems}
                  value={viewValue}
                  emptyMessage={t("No results found")}
                  width="25rem"
                  className="mobile:!w-full"
                  onChange={onViewChange}
                />
              ) : undefined
            }
          />
        )}
        <ToolbarTable
          className={classNames("!px-6 !pb-6 !pt-5", toolbarBackground)}
          classNameContentLeft="flex-1"
          search={
            onQueryChange == null
              ? undefined
              : {
                  placeholder: t("Search"),
                  options:
                    searchSuggestions != null ? localSuggestionOptions : suggestionsEnabled ? suggestionOptions : [],
                  displayResults: hasSuggestions ? "text" : "none",
                  count: reportCount,
                  label: t("Reports"),
                  cacheKey: activeTab,
                  onSelect: handleSuggestionSelect,
                  onQueryChange: handleSearchQueryChange,
                  // Without suggestions the typed text already filters, so Enter submits it. With them it only picks.
                  onSearchSubmit: suggestionsEnabled ? undefined : trackSearchSubmitted
                }
          }
          quickFilter={
            needsActionCount > 0
              ? {
                  label: t("Needs Action ({count})", { count: needsActionCount }),
                  active: needsActionActive,
                  onClick: toggleNeedsAction
                }
              : undefined
          }
          showSearchInput={showSearchInput}
          classNameContentSearch="w-[19rem] mobile:w-auto mobile:min-w-0 mobile:flex-1"
          selectedFilters={activeFilterLabels}
          showClearFilters={activeFilterLabels.length > 0}
          onClickFilterButton={() => setIsFilterDrawerOpen(true)}
          onClearFilters={clearFilters}
        />
        {source === "project" && activeTab !== "financial-reports" && (
          <Flex className={classNames("justify-end gap-2 px-6 pb-4", toolbarBackground)}>
            {activeTab === "progress-reports" && (
              <AddTreeSpeciesAction isAllProjectsView={isAllProjectsView} periods={treeSpeciesUploadPeriods} />
            )}
            <DisturbanceReportAction
              frameworkKey={projectFrameworkKey}
              isAllProjectsView={isAllProjectsView}
              onClick={openDisturbanceReportIntro}
            />
          </Flex>
        )}
      </Box>
      <ReportsFilterDrawer
        open={isFilterDrawerOpen}
        activeTab={activeTab}
        filters={selectedFilters}
        periodOptions={periodOptions}
        onApplyFilters={updateActiveFilters}
        onOpenChange={setIsFilterDrawerOpen}
        source={source}
        entityProfile={entityProfile}
        availableReportTypes={availableReportTypes}
      />
    </>
  );
};

export default ReportsIndexHeader;
