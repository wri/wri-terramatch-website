import { Flex, Text } from "@chakra-ui/react";
import { useT } from "@transifex/react";
import { FC, useCallback, useEffect, useMemo, useState } from "react";

import PageContent from "@/components/extensive/PageElements/PageContent/PageContent";
import { indexProjectConnection } from "@/connections/Entity";
import { useMyOrg } from "@/connections/Organisation";
import { useReportsContext, useReportsUrlFilters } from "@/context/reports.provider";
import { ProjectLightDto } from "@/generated/v3/entityService/entityServiceSchemas";
import { useAllPages } from "@/hooks/useConnection";
import { IndexAccordionStorageContext } from "@/hooks/useIndexAccordionOpen";
import { INDEX_SEARCH_DEBOUNCE_MS, SEARCH_URL_KEYS } from "@/hooks/useIndexViewState";
import { InfiniteScrollSentinel } from "@/hooks/useInfiniteScrollSentinel";
import { toUrlValue, useUrlFilters } from "@/hooks/useUrlFilters";
import NoResults from "@/redesignComponents/content/NoResults/NoResults";
import type { HighLevelSelectorItem } from "@/redesignComponents/Forms/Inputs/HighLevelSelector/HighLevelSelector.types";
import { LoadingIcon } from "@/redesignComponents/foundations/Icons";
import type { ListItemProps } from "@/redesignComponents/navigation/Toolbar/ToolBar.type";
import { Query, useRouter } from "@/router/useRouter";

import {
  ALL_PROJECTS_VIEW_VALUE,
  clearReportsIndexRestore,
  findAdditionalReportLocation,
  findProgressReportLocation,
  getFinancialReportSearchTerms,
  getReportsAccordionResetKey,
  getReportsIndexUrl,
  getTreeSpeciesUploadPeriods,
  isReportsIndexTab,
  readReportsIndexRestore,
  ReportsIndexRestoreState,
  ReportsIndexTab
} from "../reportIndex.utils";
import { getReportPeriodOptions, getSectionReportingPeriods } from "../reportPeriodFilter";
import { useReportsSelectionActions } from "../ReportsSelection.provider";
import { useAdditionalReportsData, useAllFinancialReportsData } from "../useAdditionalReportsData";
import { useAllProjectsReportsData } from "../useAllProjectsReportsData";
import { useReportsIndexData } from "../useReportsIndexData";
import { useReportsIndexFilters } from "../useReportsIndexFilters";
import AdditionalReportsContent from "./AdditionalReportsContent";
import ProjectReportsMetaSection from "./ProjectReportsMetaSection";
import ProjectReportsSection from "./ProjectReportsSection";
import {
  getDefaultProgressFiltersForSource,
  getFiltersForReportsTab,
  toReportFilterUrl
} from "./reportFilter.constants";
import ReportsIndexBulkBar from "./ReportsIndexBulkBar";
import ReportsIndexHeader from "./ReportsIndexHeader";

type ReportsIndexContentProps = {
  project: ProjectLightDto;
};

const ReportsIndexContent: FC<ReportsIndexContentProps> = ({ project }) => {
  const SOURCE = "project" as const;
  const t = useT();
  const router = useRouter();
  const viewFromQuery = typeof router.query.view === "string" ? router.query.view : undefined;
  const uuidFromQuery = typeof router.query.uuid === "string" ? router.query.uuid : undefined;
  const tabFromQuery = typeof router.query.tab === "string" ? router.query.tab : undefined;
  const activeTab: ReportsIndexTab = isReportsIndexTab(tabFromQuery) ? tabFromQuery : "progress-reports";
  // The filters and search of the tab in view are kept in the URL; the context remembers the other tabs' ones.
  const { filtersByTab, setFiltersByTab, queryByTab, setQueryByTab, accordionStates } = useReportsContext();
  const { filters: tabFilters } = useReportsUrlFilters();
  // A tab that hasn't been in view yet starts with the filters the page was opened with.
  const [initialFilters] = useState(tabFilters);
  const filters = useMemo(() => getFiltersForReportsTab(tabFilters, activeTab), [activeTab, tabFilters]);
  const {
    filters: { search: searchFromUrl },
    setFilters: setUrlSearch
  } = useUrlFilters(SEARCH_URL_KEYS);
  // Follows the search input as the user types; the URL catches up after a pause.
  const query = queryByTab[activeTab] ?? searchFromUrl[0] ?? "";
  const setQuery = useCallback(
    (nextQuery: string) => setQueryByTab(current => ({ ...current, [activeTab]: nextQuery })),
    [activeTab, setQueryByTab]
  );
  useEffect(() => {
    const timeoutId = window.setTimeout(
      () => setUrlSearch({ search: toUrlValue(query.trim()) }),
      INDEX_SEARCH_DEBOUNCE_MS
    );
    return () => window.clearTimeout(timeoutId);
  }, [query, setUrlSearch]);
  const accordionStorage = useMemo(() => ({ scope: activeTab, states: accordionStates }), [activeTab, accordionStates]);
  const [viewValue, setViewValue] = useState(
    viewFromQuery === ALL_PROJECTS_VIEW_VALUE ? ALL_PROJECTS_VIEW_VALUE : project.uuid
  );
  const { clearSelection } = useReportsSelectionActions();
  const [projectsLoaded, projects] = useAllPages(indexProjectConnection, {});
  const isSingleProject = projects?.length === 1;
  useEffect(() => {
    if (isSingleProject && activeTab !== "financial-reports" && viewValue !== project.uuid) setViewValue(project.uuid);
  }, [activeTab, isSingleProject, project.uuid, viewValue]);
  const projectUuidsInOrder = useMemo(() => (projects ?? []).map(item => item.uuid), [projects]);
  const [myOrgLoaded, myOrg] = useMyOrg();
  const {
    sections: financialSections,
    loading: financialLoading,
    error: financialError
  } = useAllFinancialReportsData(
    myOrgLoaded ? myOrg.organisationId ?? null : undefined,
    myOrg.organisation?.name ?? null
  );
  const organisationViewItems = useMemo<HighLevelSelectorItem[]>(
    () =>
      financialSections.flatMap(section =>
        section.organisationUuid == null
          ? []
          : [{ value: section.organisationUuid, label: section.name ?? t("Organization") }]
      ),
    [financialSections, t]
  );
  const hasFinancialReports = financialSections.length > 0;
  const isKnownProjectView = viewValue === project.uuid || (projects ?? []).some(item => item.uuid === viewValue);
  const isOrganisationView =
    organisationViewItems.some(item => item.value === viewValue) ||
    (projectsLoaded && viewFromQuery === viewValue && viewValue !== ALL_PROJECTS_VIEW_VALUE && !isKnownProjectView);
  const isAllProjectsView = viewValue === ALL_PROJECTS_VIEW_VALUE || isOrganisationView;
  const isSwitchingProject = !isAllProjectsView && viewValue !== project.uuid;
  const selectedAdditionalProject =
    activeTab !== "additional-reports" || isAllProjectsView
      ? null
      : viewValue === project.uuid
      ? project
      : (projects ?? []).find(item => item.uuid === viewValue) ?? null;
  const visibleFinancialSections = useMemo(
    () => (isOrganisationView ? financialSections.filter(({ id }) => id === viewValue) : financialSections),
    [financialSections, isOrganisationView, viewValue]
  );
  const financialSearchSuggestions = useMemo<ListItemProps[]>(() => {
    const { organisations, years } = getFinancialReportSearchTerms(visibleFinancialSections);
    return [
      ...organisations.map(label => ({ id: `organisation-${label}`, label, caption: t("Organization") })),
      ...years.map(label => ({ id: `year-${label}`, label, caption: t("Reporting Year") }))
    ];
  }, [t, visibleFinancialSections]);

  const {
    sections: progressSections,
    loading: progressLoading,
    error: progressError
  } = useReportsIndexData(project, SOURCE, project.uuid, !isAllProjectsView);
  const {
    metas: allProjectsMetas,
    loading: allProjectsLoading,
    error: allProjectsError,
    reportCount: allProjectsReportCount,
    reportCountLoading: allProjectsReportCountLoading,
    needsAction: allProjectsNeedsAction,
    reportingPeriods: allProjectsReportingPeriods,
    hasMore: allProjectsHasMore,
    loadingMore: allProjectsLoadingMore,
    loadMore: allProjectsLoadMore
  } = useAllProjectsReportsData({
    query,
    filters,
    enabled: isAllProjectsView && activeTab === "progress-reports"
  });
  const {
    sections: additionalSections,
    loading: additionalLoading,
    error: additionalError
  } = useAdditionalReportsData(
    selectedAdditionalProject ?? project,
    true,
    selectedAdditionalProject == null ? "all" : "project",
    projectUuidsInOrder
  );

  const {
    filteredProgressSections,
    filteredAdditionalSections,
    filteredFinancialSections,
    progressReportCount,
    additionalReportCount,
    financialReportCount,
    progressNeedsAction,
    additionalNeedsAction,
    financialNeedsAction
  } = useReportsIndexFilters({
    progressSections,
    additionalSections,
    financialSections: visibleFinancialSections,
    query,
    filters
  });

  const treeSpeciesUploadPeriods = useMemo(
    () =>
      isAllProjectsView || isSwitchingProject || progressLoading
        ? undefined
        : getTreeSpeciesUploadPeriods(progressSections, project.uuid),
    [isAllProjectsView, isSwitchingProject, progressLoading, progressSections, project.uuid]
  );

  const indexHref = getReportsIndexUrl(SOURCE, project.uuid, {
    tab: activeTab,
    view:
      viewValue === ALL_PROJECTS_VIEW_VALUE || isOrganisationView || activeTab !== "progress-reports"
        ? viewValue
        : undefined,
    filters: tabFilters,
    search: searchFromUrl[0]
  });

  const [restore, setRestore] = useState<ReportsIndexRestoreState | null>(null);
  const [restoreReady, setRestoreReady] = useState(false);
  const restoreReportId = restore?.reportId ?? null;

  useEffect(() => {
    setRestore(readReportsIndexRestore(indexHref));
    setRestoreReady(true);
  }, [indexHref]);

  const progressRestore = useMemo(
    () => (restoreReportId == null ? null : findProgressReportLocation(filteredProgressSections, restoreReportId)),
    [filteredProgressSections, restoreReportId]
  );
  const additionalRestore = useMemo(
    () => (restoreReportId == null ? null : findAdditionalReportLocation(filteredAdditionalSections, restoreReportId)),
    [filteredAdditionalSections, restoreReportId]
  );
  const financialRestore = useMemo(
    () => (restoreReportId == null ? null : findAdditionalReportLocation(filteredFinancialSections, restoreReportId)),
    [filteredFinancialSections, restoreReportId]
  );

  // In the "All Projects" view, the reports aren't loaded until a project is opened, so the restore
  // is located by project and the project section takes it from there.
  const allProjectsRestoreUuid = useMemo(() => {
    const projectUuid = restore?.projectUuid;
    return projectUuid != null && allProjectsMetas.some(({ uuid }) => uuid === projectUuid) ? projectUuid : undefined;
  }, [allProjectsMetas, restore]);

  const handleRowRestored = useCallback(() => {
    clearReportsIndexRestore();
    setRestore(null);
  }, []);

  useEffect(() => {
    if (!restoreReady || restoreReportId == null) return;
    const tabLoading =
      activeTab === "financial-reports"
        ? financialLoading
        : activeTab === "additional-reports"
        ? additionalLoading
        : isAllProjectsView
        ? allProjectsLoading
        : progressLoading;
    if (tabLoading) return;
    if (
      progressRestore == null &&
      additionalRestore == null &&
      financialRestore == null &&
      allProjectsRestoreUuid == null
    ) {
      // The project to restore may be on a page of the "All Projects" view that hasn't loaded yet.
      if (restore?.projectUuid != null && allProjectsHasMore) {
        allProjectsLoadMore();
        return;
      }

      clearReportsIndexRestore();
      setRestore(null);
    }
  }, [
    activeTab,
    additionalLoading,
    additionalRestore,
    allProjectsHasMore,
    allProjectsLoadMore,
    allProjectsLoading,
    allProjectsRestoreUuid,
    financialLoading,
    financialRestore,
    isAllProjectsView,
    progressLoading,
    progressRestore,
    restore?.projectUuid,
    restoreReady,
    restoreReportId
  ]);

  const reportCount =
    activeTab === "financial-reports"
      ? financialReportCount
      : activeTab === "additional-reports"
      ? additionalReportCount
      : isAllProjectsView
      ? allProjectsReportCount
      : progressReportCount;
  const reportCountLoading =
    activeTab === "additional-reports"
      ? additionalLoading
      : isAllProjectsView
      ? allProjectsReportCountLoading
      : progressLoading;
  const needsAction =
    activeTab === "financial-reports"
      ? financialNeedsAction
      : activeTab === "additional-reports"
      ? additionalNeedsAction
      : isAllProjectsView
      ? allProjectsNeedsAction
      : progressNeedsAction;
  const hasActiveSearch = query.trim().length > 0;
  const hasActivePeriodFilter =
    filters.dueDateFrom !== "" || filters.dueDateTo !== "" || filters.dueMonth !== "" || filters.dueYear !== "";
  const accordionOpenResetKey = `${viewValue}:${getReportsAccordionResetKey(query, filters)}`;
  const defaultReportTypes = getDefaultProgressFiltersForSource(SOURCE).reportTypes;
  const hasUserReportTypeFilter =
    filters.reportTypes.length !== defaultReportTypes.length ||
    defaultReportTypes.some(type => !filters.reportTypes.includes(type));
  const hasReportSubset =
    hasActiveSearch ||
    hasUserReportTypeFilter ||
    filters.statuses.length > 0 ||
    filters.updateStatuses.length > 0 ||
    hasActivePeriodFilter;

  // Built from the unfiltered sections so refining by a period never shrinks the list of periods
  // still on offer. In the "All Projects" view, the BE leaves the due date filters off its list of
  // periods for the same reason.
  const periodOptions = useMemo(
    () =>
      getReportPeriodOptions(
        isAllProjectsView ? allProjectsReportingPeriods : getSectionReportingPeriods(progressSections),
        activeTab === "financial-reports" ? visibleFinancialSections : additionalSections
      ),
    [
      activeTab,
      additionalSections,
      allProjectsReportingPeriods,
      isAllProjectsView,
      progressSections,
      visibleFinancialSections
    ]
  );

  const unfilteredPeriodsByProjectId = useMemo(
    () => new Map(progressSections.map(section => [section.id, section.periods])),
    [progressSections]
  );

  const viewItems = useMemo<HighLevelSelectorItem[]>(() => {
    if (activeTab === "financial-reports") {
      return [{ label: t("All Organizations"), value: ALL_PROJECTS_VIEW_VALUE }, ...organisationViewItems];
    }

    const projectItems =
      projects?.map(item => ({
        label: item.name ?? t("Project"),
        value: item.uuid
      })) ?? [];
    const hasCurrentProject = projectItems.some(item => item.value === project.uuid);
    const items = hasCurrentProject
      ? projectItems
      : [{ label: project.name ?? t("Project"), value: project.uuid }, ...projectItems];

    return [{ label: t("All Projects"), value: ALL_PROJECTS_VIEW_VALUE }, ...items];
  }, [activeTab, organisationViewItems, project.name, project.uuid, projects, t]);

  const headerViewValue =
    activeTab === "financial-reports"
      ? isOrganisationView
        ? viewValue
        : ALL_PROJECTS_VIEW_VALUE
      : activeTab === "additional-reports"
      ? selectedAdditionalProject != null
        ? viewValue
        : ALL_PROJECTS_VIEW_VALUE
      : isOrganisationView
      ? ALL_PROJECTS_VIEW_VALUE
      : viewValue;

  useEffect(() => {
    if (!router.isReady) return;
    const nextView =
      viewFromQuery === ALL_PROJECTS_VIEW_VALUE || (viewFromQuery != null && viewFromQuery !== "")
        ? viewFromQuery
        : activeTab === "progress-reports"
        ? uuidFromQuery ?? project.uuid
        : ALL_PROJECTS_VIEW_VALUE;
    setViewValue(nextView);
  }, [project.uuid, router.isReady, uuidFromQuery, viewFromQuery, activeTab]);

  const handleViewChange = useCallback(
    (nextView: string) => {
      clearSelection();
      setViewValue(nextView);

      if (activeTab !== "progress-reports") {
        const query = { ...router.query, view: nextView };
        void router.replace({ pathname: router.pathname, query }, undefined, { shallow: true });
        return;
      }

      if (nextView === ALL_PROJECTS_VIEW_VALUE) {
        void router.replace(
          {
            pathname: router.pathname,
            query: { ...router.query, view: ALL_PROJECTS_VIEW_VALUE }
          },
          undefined,
          { shallow: true }
        );
        return;
      }

      if (nextView === project.uuid) {
        const queryWithoutView = { ...router.query };
        delete queryWithoutView.view;
        void router.replace(
          {
            pathname: router.pathname,
            query: queryWithoutView
          },
          undefined,
          { shallow: true }
        );
        return;
      }

      void router.replace(
        getReportsIndexUrl(SOURCE, nextView, { filters: tabFilters, search: query.trim() }),
        undefined,
        { shallow: true }
      );
    },
    [clearSelection, project.uuid, router, activeTab, tabFilters, query]
  );

  const handleTabChange = useCallback(
    (tab: string) => {
      if (tab === activeTab) return;
      clearSelection();
      const nextView =
        tab === "financial-reports"
          ? ALL_PROJECTS_VIEW_VALUE
          : isOrganisationView
          ? ALL_PROJECTS_VIEW_VALUE
          : viewValue;
      setViewValue(nextView);
      // Remember the filters and search of the tab being left, and put the next tab's ones in the URL.
      setFiltersByTab(current => ({ ...current, [activeTab]: tabFilters }));
      setQueryByTab(current => ({ ...current, [activeTab]: query }));
      const urlQuery: Query = {
        ...router.query,
        ...toReportFilterUrl(filtersByTab[tab] ?? initialFilters),
        search: toUrlValue((queryByTab[tab] ?? "").trim())
      };
      if (tab === "progress-reports" && nextView === project.uuid) {
        delete urlQuery.view;
      } else {
        urlQuery.view = nextView;
      }
      if (tab !== "progress-reports") {
        urlQuery.tab = tab;
      } else {
        delete urlQuery.tab;
      }
      void router.replace({ pathname: router.pathname, query: urlQuery }, undefined, { shallow: true });
    },
    [
      activeTab,
      clearSelection,
      filtersByTab,
      initialFilters,
      isOrganisationView,
      project.uuid,
      query,
      queryByTab,
      router,
      setFiltersByTab,
      setQueryByTab,
      tabFilters,
      viewValue
    ]
  );

  useEffect(() => {
    if (activeTab === "financial-reports" && !financialLoading && !financialError && !hasFinancialReports) {
      handleTabChange("progress-reports");
    }
  }, [activeTab, financialError, financialLoading, handleTabChange, hasFinancialReports]);

  return (
    <>
      <ReportsIndexHeader
        activeTab={activeTab}
        source={SOURCE}
        projectUuid={(selectedAdditionalProject ?? project).uuid}
        projectFrameworkKey={(selectedAdditionalProject ?? project).frameworkKey}
        reportCount={reportCount}
        loading={reportCountLoading}
        needsAction={needsAction}
        viewValue={headerViewValue}
        viewItems={viewItems}
        periodOptions={periodOptions}
        onTabChange={handleTabChange}
        onViewChange={handleViewChange}
        initialQuery={query}
        onQueryChange={setQuery}
        indexHref={indexHref}
        isAllProjectsView={isAllProjectsView}
        showViewSelector={
          activeTab === "financial-reports" ? organisationViewItems.length > 1 || isOrganisationView : !isSingleProject
        }
        showFinancialTab={hasFinancialReports || activeTab === "financial-reports"}
        treeSpeciesUploadPeriods={treeSpeciesUploadPeriods}
        searchSuggestions={activeTab === "financial-reports" ? financialSearchSuggestions : undefined}
      />
      <IndexAccordionStorageContext.Provider value={accordionStorage}>
        <PageContent className="h-auto flex-1 px-2 pt-0 pb-8">
          {activeTab === "progress-reports" && (
            <>
              {(isAllProjectsView ? allProjectsLoading : progressLoading) || isSwitchingProject || !restoreReady ? (
                <Flex minHeight="15rem" alignItems="center" justifyContent="center" gap={3}>
                  <LoadingIcon boxSize={6} className="animate-spin" color="primary.700" />
                  <Text textStyle="400" color="neutral.800">
                    {t("Loading reports...")}
                  </Text>
                </Flex>
              ) : isAllProjectsView ? (
                allProjectsError ? (
                  <NoResults
                    title={t("Reports could not be loaded")}
                    description={t("Please refresh the page and try again.")}
                  />
                ) : allProjectsMetas.length === 0 ? (
                  <NoResults title={t("No reports found")} description={t("Try changing your search or filters.")} />
                ) : (
                  <div className="space-y-4">
                    {allProjectsMetas.map((meta, index) => (
                      <ProjectReportsMetaSection
                        key={meta.uuid}
                        meta={meta}
                        query={query}
                        filters={filters}
                        defaultOpen={index === 0}
                        openResetKey={accordionOpenResetKey}
                        expandForPeriodFilter={hasActivePeriodFilter}
                        hasReportSubset={hasReportSubset}
                        indexHref={indexHref}
                        restoreReportId={
                          meta.uuid === allProjectsRestoreUuid ? restoreReportId ?? undefined : undefined
                        }
                        onRowRestored={handleRowRestored}
                      />
                    ))}
                    <InfiniteScrollSentinel
                      hasMore={allProjectsHasMore}
                      loading={allProjectsLoading}
                      loadingMore={allProjectsLoadingMore}
                      label={t("Loading reports...")}
                      resetKey={allProjectsMetas.length}
                      onLoadMore={allProjectsLoadMore}
                    />
                  </div>
                )
              ) : progressError ? (
                <NoResults
                  title={t("Reports could not be loaded")}
                  description={t("Please refresh the page and try again.")}
                />
              ) : filteredProgressSections.length === 0 ? (
                hasActiveSearch ? (
                  <NoResults
                    title={t("No reports found")}
                    description={t("We couldn’t find any reports matching your search. Try a different keyword.")}
                  />
                ) : (
                  <NoResults title={t("No reports found")} description={t("Try changing your search or filters.")} />
                )
              ) : (
                <div className="space-y-4">
                  {filteredProgressSections.map((section, index) => (
                    <ProjectReportsSection
                      key={section.id}
                      section={section}
                      unfilteredPeriods={unfilteredPeriodsByProjectId.get(section.id)}
                      defaultOpen={index === 0}
                      openResetKey={accordionOpenResetKey}
                      expandForPeriodFilter={hasActivePeriodFilter}
                      metricsReady={!progressLoading}
                      hasReportSubset={hasReportSubset}
                      indexHref={indexHref}
                      restoreSectionId={progressRestore?.sectionId}
                      restorePeriodId={progressRestore?.periodId}
                      restoreReportId={restoreReportId ?? undefined}
                      onRowRestored={handleRowRestored}
                    />
                  ))}
                </div>
              )}
            </>
          )}

          {activeTab === "additional-reports" && (
            <AdditionalReportsContent
              sections={filteredAdditionalSections}
              loading={additionalLoading || !restoreReady}
              error={additionalError}
              hasActiveSearch={hasActiveSearch}
              openResetKey={accordionOpenResetKey}
              indexHref={indexHref}
              restoreGroupId={additionalRestore?.groupId}
              restoreReportId={restoreReportId ?? undefined}
              onRowRestored={handleRowRestored}
            />
          )}

          {activeTab === "financial-reports" && (
            <AdditionalReportsContent
              sections={filteredFinancialSections}
              loading={financialLoading || !restoreReady}
              error={financialError}
              hasActiveSearch={hasActiveSearch}
              openResetKey={accordionOpenResetKey}
              showGroupHeaders={false}
              indexHref={indexHref}
              restoreGroupId={financialRestore?.groupId}
              restoreReportId={restoreReportId ?? undefined}
              onRowRestored={handleRowRestored}
            />
          )}

          <ReportsIndexBulkBar indexHref={indexHref} />
        </PageContent>
      </IndexAccordionStorageContext.Provider>
    </>
  );
};

export default ReportsIndexContent;
