import { last, sortBy } from "lodash";
import { useMemo } from "react";

import { projectMetaIndexConnection, useProjectIndex } from "@/connections/Entity";
import {
  useOrganisationFinancialIndicators,
  useOrganisationFinancialReports,
  useOrganisationFundingTypes
} from "@/connections/Organisation";
import { APPROVED } from "@/constants/statuses";
import { FinancialReportLightDto, OrganisationFullDto } from "@/generated/v3/userService/userServiceSchemas";
import { useAllPages } from "@/hooks/useConnection";

export const getLatestApprovedReportUuid = (
  financialReports: Pick<FinancialReportLightDto, "uuid" | "status" | "yearOfReport" | "dueAt">[]
) =>
  last(
    sortBy(
      financialReports.filter(({ status }) => status === APPROVED),
      ({ yearOfReport }) => yearOfReport ?? -Infinity,
      ({ dueAt }) => dueAt ?? ""
    )
  )?.uuid;

export const useOrganisationOverview = (organization?: OrganisationFullDto) => {
  const organisationUuid = organization?.uuid ?? "";
  const [, { financialIndicators }] = useOrganisationFinancialIndicators({ organisationUuid });
  const [, { fundingTypes }] = useOrganisationFundingTypes({ organisationUuid });
  const [, { financialReports }] = useOrganisationFinancialReports({ organisationUuid });

  // Key indicators sum over every project, so load all pages rather than only the first.
  // Like the project profile, the indicators only count approved entities.
  const [projectsLoaded, projects] = useAllPages(projectMetaIndexConnection, {
    enabled: organisationUuid !== "",
    filter: { organisationUuid, status: [APPROVED] }
  });

  const [accessibleProjectsLoaded, { indexTotal: accessibleProjects }] = useProjectIndex({
    enabled: organisationUuid !== "",
    filter: { organisationUuid },
    pageNumber: 1,
    pageSize: 1
  });
  const totalProjects = organization?.totalProjects ?? 0;

  const latestReportUuid = useMemo(() => getLatestApprovedReportUuid(financialReports), [financialReports]);

  return {
    description: organization?.description ?? null,
    type: organization?.type ?? null,
    currency: organization?.currency ?? null,
    totalProjects,
    isMissingProjectAccess: accessibleProjectsLoaded && (accessibleProjects ?? 0) < totalProjects,
    projectsLoaded,
    projects,
    financialIndicators,
    fundingTypes,
    latestReportUuid
  };
};
