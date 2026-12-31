import { pick, union, without } from "lodash";
import { useCallback, useEffect, useMemo, useState } from "react";

import { useLightSite } from "@/connections/Entity";
import { useProjectMapIndex } from "@/connections/ProjectMapIndex";
import type { ProjectMapEntryDto } from "@/generated/v3/researchService/researchServiceSchemas";
import { useStableProps } from "@/hooks/useStableProps";
import { UrlFilters, useIsFilterChangeUrl, useUrlFilters } from "@/hooks/useUrlFilters";
import { useValueChanged } from "@/hooks/useValueChanged";

import {
  EMPTY_POLYGON_FILTER_URL,
  POLYGON_FILTER_URL_KEYS
} from "../../site/[uuid]/components/polygonFilter.constants";
import {
  ALL_PROJECTS_QUERY,
  EMPTY_PROJECT_CONTEXT_FILTERS,
  getProjectFacetFilters,
  PICKER_FACETS,
  PickerFacet,
  ProjectContextFilters
} from "../utils/projectContextFilter";

const URL_KEYS = ["projectUuid", ...PICKER_FACETS, ...POLYGON_FILTER_URL_KEYS] as const;

const toProjectUrl = (project: ProjectMapEntryDto, currentFilters: ProjectContextFilters) => ({
  projectUuid: [project.uuid],
  ...pick(getProjectFacetFilters(project, currentFilters), PICKER_FACETS)
});

const getUserSetFacets = (urlFilters: UrlFilters<(typeof URL_KEYS)[number]>) =>
  urlFilters.projectUuid.length > 0 ? [] : PICKER_FACETS.filter(facet => urlFilters[facet].length > 0);

export const useProjectContext = (enabled: boolean) => {
  const { filters: urlFilters, setFilters: setUrlFilters } = useUrlFilters(URL_KEYS);
  const filters = useStableProps<ProjectContextFilters>(
    useMemo(() => ({ ...EMPTY_PROJECT_CONTEXT_FILTERS, ...pick(urlFilters, PICKER_FACETS) }), [urlFilters])
  );
  const [userSetFacets, setUserSetFacets] = useState<PickerFacet[]>([]);
  const isFilterChangeUrl = useIsFilterChangeUrl();
  useValueChanged(urlFilters, () => {
    if (!isFilterChangeUrl) setUserSetFacets(getUserSetFacets(urlFilters));
  });

  const [areProjectsLoaded, { data: allProjects }] = useProjectMapIndex({ enabled, filter: ALL_PROJECTS_QUERY });
  const projectUuid = urlFilters.projectUuid[0];
  const selectedProject = useMemo(
    () => allProjects?.projects.find(({ uuid }) => uuid === projectUuid) ?? null,
    [allProjects, projectUuid]
  );

  const linkedSiteUuid = projectUuid == null ? urlFilters.siteUuid[0] : undefined;
  const [isLinkedSiteLoaded, { data: linkedSite }] = useLightSite({
    id: linkedSiteUuid,
    enabled: enabled && linkedSiteUuid != null
  });
  const linkedProject = useMemo(
    () =>
      linkedSiteUuid == null || linkedSite == null
        ? undefined
        : allProjects?.projects.find(({ uuid }) => uuid === linkedSite.projectUuid),
    [allProjects, linkedSite, linkedSiteUuid]
  );
  useEffect(() => {
    if (linkedProject != null) setUrlFilters(toProjectUrl(linkedProject, filters));
  }, [filters, linkedProject, setUrlFilters]);

  const isProjectLoading =
    linkedProject != null ||
    (projectUuid != null && !areProjectsLoaded) ||
    (linkedSiteUuid != null && !(areProjectsLoaded && isLinkedSiteLoaded));

  const setFacetValues = useCallback(
    (facet: PickerFacet, values: string[]) => {
      setUrlFilters({ [facet]: values });
      setUserSetFacets(current => (values.length === 0 ? without(current, facet) : union(current, [facet])));
    },
    [setUrlFilters]
  );

  const applyProject = useCallback(
    (project: ProjectMapEntryDto) => setUrlFilters({ ...EMPTY_POLYGON_FILTER_URL, ...toProjectUrl(project, filters) }),
    [filters, setUrlFilters]
  );

  const clearProjectContext = useCallback(() => {
    setUrlFilters({ ...EMPTY_POLYGON_FILTER_URL, projectUuid: [], frameworkKey: [], country: [], organisation: [] });
    setUserSetFacets([]);
  }, [setUrlFilters]);

  return {
    selectedProject,
    isProjectLoading,
    filters,
    userSetFacets,
    setFacetValues,
    applyProject,
    clearProjectContext
  };
};

export type ProjectContext = ReturnType<typeof useProjectContext>;
