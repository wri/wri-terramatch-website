import { useEffect, useMemo } from "react";

import {
  EntityNeedsActionSummary,
  getNeedsActionStatuses,
  isEntityNeedsActionSelection
} from "@/components/extensive/EntityIndex/needsAction";
import { indexProjectConnection, projectNurseriesMetaIndexConnection, useNurseryCounts } from "@/connections/Entity";
import { useAllPages, useInfinitePages } from "@/hooks/useConnection";
import ApiSlice from "@/store/apiSlice";

import { projectSupportsNurseries } from "./nurseryIndex.utils";

const PROJECT_PAGE_SIZE = 10;

/** The URL query params that hold the status filters of a nurseries index. */
export const NURSERY_INDEX_FILTER_URL_KEYS = ["status", "update"] as const;

export type NurseriesIndexQuery = {
  search: string;
  statuses: string[];
  updates: string[];
  /** Only this project, for the project's nurseries tab. */
  projectUuid?: string;
  /** Bumped after a bulk action, so the lists and counts are fetched again. */
  reloadNonce: number;
};

/**
 * Index data for the nurseries page. Like the reports index, the server applies the filters: the project list
 * comes from the nurseries meta endpoint, and each project section loads its own nurseries when it opens.
 */
export const useNurseriesIndexData = ({ search, statuses, updates, projectUuid, reloadNonce }: NurseriesIndexQuery) => {
  const filter = useMemo(() => {
    const needsAction = isEntityNeedsActionSelection(statuses, updates);
    const selectedStatuses = needsAction ? getNeedsActionStatuses(statuses, updates) : statuses;
    return {
      search: search === "" ? undefined : search,
      status: selectedStatuses.length > 0 ? selectedStatuses : undefined,
      updateRequestStatus: updates.length > 0 ? updates : undefined,
      // While "Needs Action" is on, its update status only applies to the approved nurseries.
      needsAction: needsAction ? true : undefined,
      projectUuid
    };
  }, [projectUuid, search, statuses, updates]);

  useEffect(() => {
    if (reloadNonce === 0) return;
    ApiSlice.pruneIndex("projectNurseriesMetas", "");
    ApiSlice.pruneIndex("nurseries", "");
    ApiSlice.pruneCache("entityCounts");
  }, [reloadNonce]);

  const metaList = useInfinitePages(projectNurseriesMetaIndexConnection, { filter }, PROJECT_PAGE_SIZE);
  const [countLoaded, { data: counts }] = useNurseryCounts(filter);
  // What the "Needs Action" quick filter matches with the current search and filters, other than the statuses.
  const needsActionFilter = useMemo(
    () => ({ ...filter, status: undefined, updateRequestStatus: undefined, needsAction: true }),
    [filter]
  );
  const [, { data: needsActionCounts }] = useNurseryCounts(needsActionFilter);
  const needsAction = useMemo<EntityNeedsActionSummary>(
    () => ({
      count: needsActionCounts?.total ?? 0,
      statuses: needsActionCounts?.needsActionStatuses ?? [],
      updateStatuses: needsActionCounts?.needsActionUpdateRequestStatuses ?? []
    }),
    [needsActionCounts]
  );
  const [, projectRows] = useAllPages(indexProjectConnection, {});

  const metas = useMemo(
    () => metaList.data.filter(meta => projectSupportsNurseries(meta.frameworkKey)),
    [metaList.data]
  );
  const projects = useMemo(
    () => projectRows.filter(project => projectSupportsNurseries(project.frameworkKey)),
    [projectRows]
  );

  return {
    loading: !metaList.loaded || !countLoaded,
    error: metaList.loadFailure != null,
    metas,
    projects,
    nurseryTotal: counts?.total ?? 0,
    needsAction,
    hasMore: metaList.hasMore,
    loadingMore: metaList.loadingMore,
    loadMore: metaList.loadMore
  };
};
