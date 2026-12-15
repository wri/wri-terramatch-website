import { Flex, Text } from "@chakra-ui/react";
import { useT } from "@transifex/react";
import { FC, useCallback, useEffect, useMemo, useState } from "react";

import PageContent from "@/components/extensive/PageElements/PageContent/PageContent";
import { indexProjectConnection } from "@/connections/Entity";
import { useMyOrg } from "@/connections/Organisation";
import { useReportsContext, useReportsTabFilters } from "@/context/reports.provider";
import { ProjectLightDto } from "@/generated/v3/entityService/entityServiceSchemas";
import { useAllPages } from "@/hooks/useConnection";
import { IndexAccordionStorageContext } from "@/hooks/useIndexAccordionOpen";
import { InfiniteScrollSentinel } from "@/hooks/useInfiniteScrollSentinel";
import NoResults from "@/redesignComponents/content/NoResults/NoResults";
import type { HighLevelSelectorItem } from "@/redesignComponents/Forms/Inputs/HighLevelSelector/HighLevelSelector.types";
import { LoadingIcon } from "@/redesignComponents/foundations/Icons";
import { useRouter } from "@/router/useRouter";

import {
  ALL_PROJECTS_VIEW_VALUE,
  clearReportsIndexRestore,
  findAdditionalReportLocation,
  findProgressReportLocation,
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
import { useAdditionalReportsData } from "../useAdditionalReportsData";
import { useAllProjectsReportsData } from "../useAllProjectsReportsData";
import { useReportsIndexData } from "../useReportsIndexData";
import { useReportsIndexFilters } from "../useReportsIndexFilters";
import AdditionalReportsContent from "./AdditionalReportsContent";
import ProjectReportsMetaSection from "./ProjectReportsMetaSection";
import ProjectReportsSection from "./ProjectReportsSection";
import { getDefaultProgressFiltersForSource, getFiltersForReportsTab } from "./reportFilter.constants";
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
  // Read for the tab being rendered, so a tab switch never shows the other tab's filters.
  const { queryByTab, setQueryByTab, accordionStates } = useReportsContext();
  const { filters: tabFilters } = useReportsTabFilters(activeTab);
  const filters = useMemo(() => getFiltersForReportsTab(tabFilters, activeTab), [activeTab, tabFilters]);
  const query = queryByTab[activeTab] ?? "";
  const setQuery = useCallback(
    (nextQuery: string) => setQueryByTab(current => ({ ...current, [activeTab]: nextQuery })),
    [activeTab, setQueryByTab]
  );
  const accordionStorage = useMemo(() => ({ scope: activeTab, states: accordionStates }), [activeTab, accordionStates]);
  const [viewValue, setViewValue] = useState(
    viewFromQuery === ALL_PROJECTS_VIEW_VALUE ? ALL_PROJECTS_VIEW_VALUE : project.uuid
  );
  const { clearSelection } = useReportsSelectionActions();
  const [projectsLoaded, projects] = useAllPages(indexProjectConnection, {});
  const isSingleProject = projects?.length === 1;
  useEffect(() => {
    if (isSingleProject && viewValue !== project.uuid) setViewValue(project.uuid);
  }, [isSingleProject, project.uuid, viewValue]);
  const projectUuidsInOrder = useMemo(() => (projects ?? []).map(item => item.uuid), [projects]);
  const [, myOrg] = useMyOrg();
  const myOrganisationUuid = myOrg.organisationId;
  const myOrganisationName = myOrg.organisation?.name;
  const organisationViewItems = useMemo<HighLevelSelectorItem[]>(() => {
    const labelsByUuid = new Map<string, string>();
    (projects ?? []).forEach(item => {
      if (item.organisationUuid == null || labelsByUuid.has(item.organisationUuid)) return;
      labelsByUuid.set(item.organisationUuid, item.organisationName ?? t("Organisation"));
    });
    if (project.organisationUuid != null && !labelsByUuid.has(project.organisationUuid)) {
      labelsByUuid.set(project.organisationUuid, project.organisationName ?? t("Organisation"));
    }
    // Members can reach their own organisation's financial reports even when they are on none of its projects.
    if (myOrganisationUuid != null && !labelsByUuid.has(myOrganisationUuid)) {
      labelsByUuid.set(myOrganisationUuid, myOrganisationName ?? t("Organisation"));
    }

    return Array.from(labelsByUuid.entries())
      .sort((a, b) => a[1].localeCompare(b[1]))
      .map(([value, label]) => ({ value, label }));
  }, [myOrganisationName, myOrganisationUuid, project.organisationName, project.organisationUuid, projects, t]);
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
  const additionalOrganisationUuid =
    activeTab === "additional-reports"
      ? viewValue === ALL_PROJECTS_VIEW_VALUE || selectedAdditionalProject != null
        ? null
        : viewValue
      : viewValue === ALL_PROJECTS_VIEW_VALUE
      ? null
      : isOrganisationView
      ? viewValue
      : project.organisationUuid ?? null;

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
    selectedAdditionalProject == null ? additionalOrganisationUuid : null,
    selectedAdditionalProject == null ? "organisation" : "project",
    projectUuidsInOrder
  );

  const {
    filteredProgressSections,
    filteredAdditionalSections,
    progressReportCount,
    additionalReportCount,
    progressNeedsAction,
    additionalNeedsAction
  } = useReportsIndexFilters({ progressSections, additionalSections, query, filters });

  // Built from every progress report of the project, so the filters in use don't change what can be uploaded to.
  const treeSpeciesUploadPeriods = useMemo(() => {
    if (isAllProjectsView || isSwitchingProject || progressLoading) return undefined;
    const section = progressSections.find(({ id }) => id === project.uuid);
    return section == null ? [] : getTreeSpeciesUploadPeriods(section);
  }, [isAllProjectsView, isSwitchingProject, progressLoading, progressSections, project.uuid]);

  const reportTypeFromQuery = typeof router.query.reportType === "string" ? router.query.reportType : undefined;
  const indexHref = getReportsIndexUrl(SOURCE, project.uuid, {
    tab: activeTab,
    view:
      viewValue === ALL_PROJECTS_VIEW_VALUE || isOrganisationView || activeTab === "additional-reports"
        ? viewValue
        : undefined,
    reportType: reportTypeFromQuery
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
      activeTab === "additional-reports" ? additionalLoading : isAllProjectsView ? allProjectsLoading : progressLoading;
    if (tabLoading) return;
    if (progressRestore == null && additionalRestore == null && allProjectsRestoreUuid == null) {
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
    isAllProjectsView,
    progressLoading,
    progressRestore,
    restore?.projectUuid,
    restoreReady,
    restoreReportId
  ]);

  const reportCount =
    activeTab === "additional-reports"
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
    activeTab === "additional-reports"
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
        additionalSections
      ),
    [additionalSections, allProjectsReportingPeriods, isAllProjectsView, progressSections]
  );

  const unfilteredPeriodsByProjectId = useMemo(
    () => new Map(progressSections.map(section => [section.id, section.periods])),
    [progressSections]
  );

  const viewItems = useMemo<HighLevelSelectorItem[]>(() => {
    const projectItems =
      projects?.map(item => ({
        label: item.name ?? t("Project"),
        value: item.uuid
      })) ?? [];
    const hasCurrentProject = projectItems.some(item => item.value === project.uuid);
    const items = hasCurrentProject
      ? projectItems
      : [{ label: project.name ?? t("Project"), value: project.uuid }, ...projectItems];

    if (activeTab === "additional-reports") {
      return [
        { label: t("All"), value: ALL_PROJECTS_VIEW_VALUE },
        ...items.map(item => ({ ...item, group: t("Projects") })),
        ...organisationViewItems.map(item => ({ ...item, group: t("Organizations") }))
      ];
    }

    return [{ label: t("All Projects"), value: ALL_PROJECTS_VIEW_VALUE }, ...items];
  }, [activeTab, organisationViewItems, project.name, project.uuid, projects, t]);

  const headerViewValue =
    activeTab === "additional-reports"
      ? viewValue === ALL_PROJECTS_VIEW_VALUE
        ? ALL_PROJECTS_VIEW_VALUE
        : selectedAdditionalProject != null
        ? viewValue
        : additionalOrganisationUuid ?? ALL_PROJECTS_VIEW_VALUE
      : isOrganisationView
      ? ALL_PROJECTS_VIEW_VALUE
      : viewValue;

  useEffect(() => {
    if (!router.isReady) return;
    const nextView =
      viewFromQuery === ALL_PROJECTS_VIEW_VALUE || (viewFromQuery != null && viewFromQuery !== "")
        ? viewFromQuery
        : activeTab === "additional-reports"
        ? project.organisationUuid ?? ALL_PROJECTS_VIEW_VALUE
        : uuidFromQuery ?? project.uuid;
    setViewValue(nextView);
  }, [project.uuid, project.organisationUuid, router.isReady, uuidFromQuery, viewFromQuery, activeTab]);

  const handleViewChange = useCallback(
    (nextView: string) => {
      clearSelection();
      setViewValue(nextView);

      if (activeTab === "additional-reports") {
        const query = { ...router.query };
        if (nextView === ALL_PROJECTS_VIEW_VALUE) {
          query.view = ALL_PROJECTS_VIEW_VALUE;
        } else {
          query.view = nextView;
        }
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
        getReportsIndexUrl(SOURCE, nextView, {
          reportType: reportTypeFromQuery
        }),
        undefined,
        { shallow: true }
      );
    },
    [clearSelection, project.uuid, router, activeTab, reportTypeFromQuery]
  );

  const handleTabChange = useCallback(
    (tab: string) => {
      clearSelection();
      // The project filter holds across tabs. Organisation views only exist in Additional Reports, so
      // they fall back to All Projects when switching to Progress Reports.
      const nextView = tab === "progress-reports" && isOrganisationView ? ALL_PROJECTS_VIEW_VALUE : viewValue;
      setViewValue(nextView);
      const query = { ...router.query };
      if (tab === "progress-reports" && nextView === project.uuid) {
        delete query.view;
      } else {
        query.view = nextView;
      }
      if (tab === "additional-reports") {
        query.tab = tab;
        delete query.reportType;
      } else {
        delete query.tab;
      }
      void router.replace({ pathname: router.pathname, query }, undefined, { shallow: true });
    },
    [clearSelection, isOrganisationView, project.uuid, router, viewValue]
  );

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
        onQueryChange={setQuery}
        indexHref={indexHref}
        isAllProjectsView={isAllProjectsView}
        showViewSelector={!isSingleProject}
        treeSpeciesUploadPeriods={treeSpeciesUploadPeriods}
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

          <ReportsIndexBulkBar indexHref={indexHref} />
        </PageContent>
      </IndexAccordionStorageContext.Provider>
    </>
  );
};

export default ReportsIndexContent;
