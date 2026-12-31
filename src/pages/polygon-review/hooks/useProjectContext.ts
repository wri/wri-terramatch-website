import { pick, union, without } from "lodash";
import { useCallback, useEffect, useMemo, useState } from "react";

import { useLightSite } from "@/connections/Entity";
import { useProjectMapIndex } from "@/connections/ProjectMapIndex";
import type { ProjectMapEntryDto } from "@/generated/v3/researchService/researchServiceSchemas";
import { useStableProps } from "@/hooks/useStableProps";
import { useUrlFilters } from "@/hooks/useUrlFilters";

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

export const useProjectContext = (enabled: boolean) => {
  const { filters: urlFilters, setFilters: setUrlFilters } = useUrlFilters(URL_KEYS);
  const filters = useStableProps<ProjectContextFilters>(
    useMemo(() => ({ ...EMPTY_PROJECT_CONTEXT_FILTERS, ...pick(urlFilters, PICKER_FACETS) }), [urlFilters])
  );
  const [userSetFacets, setUserSetFacets] = useState<PickerFacet[]>([]);

  const [, { data: allProjects }] = useProjectMapIndex({ enabled, filter: ALL_PROJECTS_QUERY });
  const projectUuid = urlFilters.projectUuid[0];
  const selectedProject = useMemo(
    () => allProjects?.projects.find(({ uuid }) => uuid === projectUuid) ?? null,
    [allProjects, projectUuid]
  );

  const linkedSiteUuid = projectUuid == null ? urlFilters.siteUuid[0] : undefined;
  const [, { data: linkedSite }] = useLightSite({ id: linkedSiteUuid, enabled: enabled && linkedSiteUuid != null });
  useEffect(() => {
    if (linkedSiteUuid == null || linkedSite == null) return;

    const project = allProjects?.projects.find(({ uuid }) => uuid === linkedSite.projectUuid);
    if (project != null) setUrlFilters(toProjectUrl(project, filters));
  }, [allProjects, filters, linkedSite, linkedSiteUuid, setUrlFilters]);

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

  return { selectedProject, filters, userSetFacets, setFacetValues, applyProject, clearProjectContext };
};

export type ProjectContext = ReturnType<typeof useProjectContext>;
