import { useMemo } from "react";

import { getNeedsActionStatuses, isEntityNeedsActionSelection } from "@/components/extensive/EntityIndex/needsAction";
import { indexSiteConnection, useFullProject } from "@/connections/Entity";
import { toFramework } from "@/context/framework.provider";
import type { ProjectSitesMetaDto } from "@/generated/v3/entityService/entityServiceSchemas";
import { useInfinitePages } from "@/hooks/useConnection";

import type { SiteIndexStatus, SiteIndexUpdate } from "./siteIndex.types";
import { buildProjectMetrics, mapSiteToIndexSite, toSiteIndexUpdateRequestStatuses } from "./siteIndex.utils";

const SITE_PAGE_SIZE = 100;

export type SiteProjectFilters = {
  search: string;
  statusFilters: SiteIndexStatus[];
  updateFilters: SiteIndexUpdate[];
};

/**
 * Loads one project's sites, a page at a time, with the same filters the index applies on the server, and the
 * project's header metrics. Only enabled once the project section is opened.
 */
export const useSiteProjectRows = (meta: ProjectSitesMetaDto, filters: SiteProjectFilters, enabled: boolean) => {
  const { search, statusFilters, updateFilters } = filters;
  const updateRequestStatuses = useMemo(() => toSiteIndexUpdateRequestStatuses(updateFilters), [updateFilters]);
  const filter = useMemo(() => {
    const needsAction = isEntityNeedsActionSelection(statusFilters, updateRequestStatuses);
    const selectedStatuses = needsAction ? getNeedsActionStatuses(statusFilters, updateRequestStatuses) : statusFilters;
    return {
      projectUuid: meta.uuid,
      search: search === "" ? undefined : search,
      status: selectedStatuses.length > 0 ? selectedStatuses : undefined,
      updateRequestStatus: updateRequestStatuses.length === 0 ? undefined : updateRequestStatuses,
      // While "Needs Action" is on, its update status only applies to the approved sites.
      needsAction: needsAction ? true : undefined
    };
  }, [meta.uuid, search, statusFilters, updateRequestStatuses]);

  const sites = useInfinitePages(indexSiteConnection, { enabled, filter }, SITE_PAGE_SIZE);
  const [metricsLoaded, { data: fullProjectData }] = useFullProject({ id: meta.uuid, enabled });
  const fullProject = fullProjectData?.lightResource === false ? fullProjectData : undefined;

  const frameworkKey = toFramework(meta.frameworkKey);
  const rows = useMemo(
    () => sites.data.map(site => mapSiteToIndexSite(site, frameworkKey)),
    [frameworkKey, sites.data]
  );
  const metrics = useMemo(
    () =>
      buildProjectMetrics(frameworkKey, fullProject, {
        treesPlanted: meta.treesPlantedTotal,
        hectaresRestored: meta.hectaresRestoredTotal,
        aNatRegenerationGoal: meta.aNatRegenerationGoalTotal
      }),
    [frameworkKey, fullProject, meta.aNatRegenerationGoalTotal, meta.hectaresRestoredTotal, meta.treesPlantedTotal]
  );

  return {
    loaded: sites.loaded,
    rows,
    hasMore: sites.hasMore,
    loadingMore: sites.loadingMore,
    loadMore: sites.loadMore,
    loadFailure: sites.loadFailure,
    metricsLoaded,
    metrics
  };
};
