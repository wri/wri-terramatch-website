import { useEffect } from "react";

import { loadLightSite, useLightSiteList } from "@/connections/Entity";
import { useStableProps } from "@/hooks/useStableProps";

import { SiteFilterOption, toSiteFilterOption } from "../components/polygonFilter.constants";

export const useSiteFilterOptions = (sites: SiteFilterOption[]): SiteFilterOption[] => {
  const [, { data: cachedSites }] = useLightSiteList({ ids: sites.map(({ value }) => value) });

  const missingUuids = useStableProps(
    sites.filter((_, index) => cachedSites?.[index] == null).map(({ value }) => value)
  );
  useEffect(() => {
    for (const id of missingUuids) void loadLightSite({ id });
  }, [missingUuids]);

  return useStableProps(
    sites.map((option, index) => {
      const site = cachedSites?.[index];
      return site == null ? option : toSiteFilterOption(site);
    })
  );
};
