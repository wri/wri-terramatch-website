import { useCallback, useMemo } from "react";

import { useUrlFilters } from "@/hooks/useUrlFilters";

import type { SiteIndexFilterStatus, SiteIndexFilterUpdate } from "./SiteIndexFilterDrawer";

const SITE_FILTER_URL_KEYS = ["status", "update"] as const;

const FILTER_STATUSES: SiteIndexFilterStatus[] = ["draft", "pending-approval", "information-required", "approved"];

const FILTER_UPDATES: SiteIndexFilterUpdate[] = ["draft", "pending-approval", "information-required", "complete"];

const isFilterStatus = (value: string): value is SiteIndexFilterStatus =>
  FILTER_STATUSES.some(status => status === value);

const isFilterUpdate = (value: string): value is SiteIndexFilterUpdate =>
  FILTER_UPDATES.some(update => update === value);

/** The status filters of a sites index, kept in the URL. Values the filters don't offer are ignored. */
export const useSiteIndexUrlFilters = () => {
  const { filters, setFilters } = useUrlFilters(SITE_FILTER_URL_KEYS);
  const statusFilters = useMemo(() => filters.status.filter(isFilterStatus), [filters.status]);
  const updateFilters = useMemo(() => filters.update.filter(isFilterUpdate), [filters.update]);

  const setSiteFilters = useCallback(
    (nextStatusFilters: SiteIndexFilterStatus[], nextUpdateFilters: SiteIndexFilterUpdate[]) =>
      setFilters({ status: nextStatusFilters, update: nextUpdateFilters }),
    [setFilters]
  );

  return { statusFilters, updateFilters, setFilters: setSiteFilters };
};
