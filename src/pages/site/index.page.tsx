import { useT } from "@transifex/react";
import { FC, useCallback, useEffect, useMemo, useState } from "react";

import EntityIndexAnalyticsProvider from "@/components/extensive/EntityIndex/EntityIndexAnalytics.provider";
import IndexLoadingRow from "@/components/extensive/EntityIndex/IndexLoadingRow";
import PageContent from "@/components/extensive/PageElements/PageContent/PageContent";
import { useIndexViewState } from "@/hooks/useIndexViewState";
import { InfiniteScrollSentinel } from "@/hooks/useInfiniteScrollSentinel";
import NoResults from "@/redesignComponents/content/NoResults/NoResults";
import { showToast } from "@/redesignComponents/status/Toast/showToast";
import { useRouter } from "@/router/useRouter";
import ResponsiveTypography from "@/styles/ResponsiveTypography";
import { PAGE_CONTEXT_SITES_INDEX } from "@/utils/analytics/pageContext";

import { ALL_PROJECTS_VIEW, getSiteCreateUrl } from "./components/siteIndex.utils";
import SiteIndexBulkBar from "./components/SiteIndexBulkBar";
import { type SiteIndexFilterStatus, type SiteIndexFilterUpdate } from "./components/SiteIndexFilterDrawer";
import SiteIndexHeader from "./components/SiteIndexHeader";
import SiteIndexSelectionProvider, { useSiteIndexSelectionActions } from "./components/SiteIndexSelection.provider";
import SiteProjectSection from "./components/SiteProjectSection";
import { useSiteIndexData } from "./components/useSiteIndexData";

const SiteIndexPageContent: FC = () => {
  const t = useT();
  const router = useRouter();
  const { clearSelection } = useSiteIndexSelectionActions();
  const [reloadNonce, setReloadNonce] = useState(0);
  const [statusFilters, setStatusFilters] = useState<SiteIndexFilterStatus[]>([]);
  const [updateFilters, setUpdateFilters] = useState<SiteIndexFilterUpdate[]>([]);
  const [needsAction, setNeedsAction] = useState(false);
  const {
    view: selectedProject,
    query: searchQuery,
    setQuery: setSearchQuery,
    debouncedQuery: debouncedSearch,
    hasHydratedQuery,
    handleViewChange
  } = useIndexViewState({ basePath: "/site", allProjectsValue: ALL_PROJECTS_VIEW, onViewChange: clearSelection });

  const hasActiveSearch = searchQuery.trim() !== "";
  const hasAppliedFilters = statusFilters.length > 0 || updateFilters.length > 0;
  const hasActiveFilters = hasActiveSearch || hasAppliedFilters;
  const filtering = searchQuery.trim() !== debouncedSearch;
  const { loading, error, metas, projects, siteTotal, needsActionTotal, hasMore, loadingMore, loadMore } =
    useSiteIndexData({
      search: debouncedSearch,
      statusFilters,
      updateFilters,
      needsAction,
      projectUuid: selectedProject === ALL_PROJECTS_VIEW ? undefined : selectedProject,
      enabled: hasHydratedQuery,
      reloadNonce
    });
  const singleProjectId = projects.length === 1 ? projects[0].id : undefined;
  const accordionOpenResetKey = `${selectedProject}:${debouncedSearch}:${needsAction}:${statusFilters.join(
    ","
  )}:${updateFilters.join(",")}`;
  const sectionFilters = useMemo(
    () => ({ search: debouncedSearch, statusFilters, updateFilters, needsAction }),
    [debouncedSearch, needsAction, statusFilters, updateFilters]
  );

  const handleSitesChanged = useCallback(() => setReloadNonce(current => current + 1), []);

  useEffect(() => {
    if (singleProjectId != null && selectedProject !== singleProjectId) handleViewChange(singleProjectId);
  }, [handleViewChange, selectedProject, singleProjectId]);

  const handleAddSite = useCallback(() => {
    const targetProject = projects.find(project => project.id === selectedProject);
    if (targetProject == null) {
      showToast({
        label: t("Select a project from View to add a site."),
        type: "warning",
        placement: "bottom",
        duration: 5000
      });
      return;
    }

    void router.push(getSiteCreateUrl(targetProject));
  }, [projects, router, selectedProject, t]);

  const handleApplyFilters = useCallback(
    (
      nextStatusFilters: SiteIndexFilterStatus[],
      nextUpdateFilters: SiteIndexFilterUpdate[],
      nextNeedsAction: boolean
    ) => {
      setStatusFilters(nextStatusFilters);
      setUpdateFilters(nextUpdateFilters);
      setNeedsAction(nextNeedsAction);
    },
    []
  );

  return (
    <>
      <ResponsiveTypography />
      <SiteIndexHeader
        siteCount={siteTotal}
        selectedProject={selectedProject}
        viewProjects={projects}
        statusFilters={statusFilters}
        updateFilters={updateFilters}
        needsAction={needsAction}
        needsActionCount={needsActionTotal}
        filtering={filtering}
        onApplyFilters={handleApplyFilters}
        onViewChange={handleViewChange}
        showViewSelector={singleProjectId == null}
        onAddSite={handleAddSite}
        onQueryChange={setSearchQuery}
      />

      <PageContent className="h-auto flex-1 px-2 py-0">
        {loading ? (
          <IndexLoadingRow label={t("Loading sites...")} minHeight="15rem" />
        ) : error ? (
          <NoResults title={t("Sites could not be loaded")} description={t("Please refresh the page and try again.")} />
        ) : metas.length === 0 && !hasMore ? (
          <NoResults
            title={t("No sites found")}
            description={
              hasActiveSearch
                ? t("We couldn’t find any sites matching your search. Try a different keyword.")
                : hasAppliedFilters
                ? t("We couldn’t find any sites matching your filters. Try adjusting or clearing your filters.")
                : t("No sites have been added yet.")
            }
          />
        ) : (
          <div className="space-y-4">
            {metas.map((meta, index) => (
              <SiteProjectSection
                key={`${selectedProject}-${meta.uuid}`}
                meta={meta}
                filters={sectionFilters}
                isFiltered={hasActiveFilters}
                defaultOpen={index === 0}
                openResetKey={accordionOpenResetKey}
              />
            ))}
            <InfiniteScrollSentinel
              hasMore={hasMore}
              loading={loading}
              loadingMore={loadingMore}
              label={t("Loading...")}
              resetKey={metas.length}
              onLoadMore={loadMore}
            />
          </div>
        )}
        <SiteIndexBulkBar onSitesChanged={handleSitesChanged} />
      </PageContent>
    </>
  );
};

const SiteIndexPage: FC = () => (
  <EntityIndexAnalyticsProvider pageContext={PAGE_CONTEXT_SITES_INDEX}>
    <SiteIndexSelectionProvider>
      <SiteIndexPageContent />
    </SiteIndexSelectionProvider>
  </EntityIndexAnalyticsProvider>
);

export default SiteIndexPage;
