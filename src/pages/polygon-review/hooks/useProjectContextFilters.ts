import { union, without } from "lodash";
import { useCallback, useState } from "react";

import type { ProjectMapEntryDto } from "@/generated/v3/researchService/researchServiceSchemas";

import {
  EMPTY_PROJECT_CONTEXT_FILTERS,
  getProjectFacetFilters,
  ProjectContextFacet,
  ProjectContextFilters
} from "../utils/projectContextFilter";

export const useProjectContextFilters = () => {
  const [filters, setFilters] = useState<ProjectContextFilters>(EMPTY_PROJECT_CONTEXT_FILTERS);
  const [userSetFacets, setUserSetFacets] = useState<ProjectContextFacet[]>([]);

  const setFacetValues = useCallback((facet: ProjectContextFacet, values: string[]) => {
    setFilters(current => ({ ...current, [facet]: values }));
    setUserSetFacets(current => (values.length === 0 ? without(current, facet) : union(current, [facet])));
  }, []);

  const applyProjectFilters = useCallback(
    (project: ProjectMapEntryDto) => setFilters(current => getProjectFacetFilters(project, current)),
    []
  );

  const clearFilters = useCallback(() => {
    setFilters(EMPTY_PROJECT_CONTEXT_FILTERS);
    setUserSetFacets([]);
  }, []);

  return { filters, userSetFacets, setFacetValues, applyProjectFilters, clearFilters };
};
