import { useMemo } from "react";

import { getNeedsActionStatuses, isEntityNeedsActionSelection } from "@/components/extensive/EntityIndex/needsAction";
import { indexNurseryConnection } from "@/connections/Entity";
import type { ProjectNurseriesMetaDto } from "@/generated/v3/entityService/entityServiceSchemas";
import { useInfinitePages } from "@/hooks/useConnection";

import { toNurseryIndexRows } from "./nurseryIndex.utils";

const NURSERY_PAGE_SIZE = 100;

export type NurseryProjectFilters = {
  search: string;
  statuses: string[];
  updates: string[];
};

/**
 * Loads one project's nurseries, a page at a time, with the same filters the index applies on the server.
 * Only enabled once the project section is opened.
 */
export const useNurseryProjectRows = (
  meta: ProjectNurseriesMetaDto,
  filters: NurseryProjectFilters,
  enabled: boolean
) => {
  const { search, statuses, updates } = filters;
  const filter = useMemo(() => {
    const needsAction = isEntityNeedsActionSelection(statuses, updates);
    const selectedStatuses = needsAction ? getNeedsActionStatuses(statuses, updates) : statuses;
    return {
      projectUuid: meta.uuid,
      search: search === "" ? undefined : search,
      status: selectedStatuses.length > 0 ? selectedStatuses : undefined,
      updateRequestStatus: updates.length > 0 ? updates : undefined,
      // While "Needs Action" is on, its update status only applies to the approved nurseries.
      needsAction: needsAction ? true : undefined
    };
  }, [meta.uuid, search, statuses, updates]);

  const nurseries = useInfinitePages(indexNurseryConnection, { enabled, filter }, NURSERY_PAGE_SIZE);

  const rows = useMemo(
    () => toNurseryIndexRows(nurseries.data, { uuid: meta.uuid, frameworkKey: meta.frameworkKey }),
    [meta.frameworkKey, meta.uuid, nurseries.data]
  );

  return {
    loaded: nurseries.loaded,
    rows,
    hasMore: nurseries.hasMore,
    loadingMore: nurseries.loadingMore,
    loadMore: nurseries.loadMore,
    loadFailure: nurseries.loadFailure,
    goal: meta.seedlingsGrownGoalTotal
  };
};
