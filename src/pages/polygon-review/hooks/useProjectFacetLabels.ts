import { useT } from "@transifex/react";
import { startCase } from "lodash";
import { useCallback, useMemo } from "react";

import { useGadmOptions } from "@/connections/Gadm";
import { useProjectFilterOptions } from "@/connections/ProjectFilterOptions";
import { useReportingFrameworks } from "@/connections/ReportingFramework";
import { getProjectCohortOptions } from "@/constants/options/cohort";

import {
  EMPTY_PROJECT_CONTEXT_FILTERS,
  ProjectContextFacet,
  toProjectFilterQuery
} from "../utils/projectContextFilter";

const ALL_PROJECTS_QUERY = toProjectFilterQuery(EMPTY_PROJECT_CONTEXT_FILTERS);

export const useProjectFacetLabels = () => {
  const t = useT();
  const [, { data: frameworks }] = useReportingFrameworks({});
  const [, { data: filterOptions }] = useProjectFilterOptions({ filter: ALL_PROJECTS_QUERY });
  const countryOptions = useGadmOptions({ level: 0 });

  const labels = useMemo<Record<ProjectContextFacet, Map<string, string>>>(
    () => ({
      frameworkKey: new Map(
        (frameworks ?? []).flatMap(({ slug, name }) => (slug == null ? [] : [[slug, name] as const]))
      ),
      country: new Map((countryOptions ?? []).map(({ value, title }) => [String(value), title])),
      organisation: new Map(
        (filterOptions?.organisations ?? []).flatMap(({ uuid, name }) => (name == null ? [] : [[uuid, name] as const]))
      ),
      cohort: new Map(getProjectCohortOptions(t).map(({ value, title }) => [String(value), title]))
    }),
    [countryOptions, filterOptions, frameworks, t]
  );

  return useCallback(
    (facet: ProjectContextFacet, value: string) => labels[facet].get(value) ?? startCase(value),
    [labels]
  );
};
