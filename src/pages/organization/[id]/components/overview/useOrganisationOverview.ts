import { last, sortBy } from "lodash";
import { useMemo } from "react";

import { useProjectMetaIndex } from "@/connections/Entity";
import {
  useOrganisationFinancialIndicators,
  useOrganisationFinancialReports,
  useOrganisationFundingTypes
} from "@/connections/Organisation";
import { APPROVED } from "@/constants/statuses";
import { FinancialReportLightDto, OrganisationFullDto } from "@/generated/v3/userService/userServiceSchemas";

const PROJECTS_PAGE_SIZE = 100;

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

  const [projectsLoaded, { data: projects }] = useProjectMetaIndex({
    enabled: organisationUuid !== "",
    filter: { organisationUuid },
    pageNumber: 1,
    pageSize: PROJECTS_PAGE_SIZE
  });

  const latestReportUuid = useMemo(() => getLatestApprovedReportUuid(financialReports), [financialReports]);

  return {
    description: organization?.description ?? null,
    type: organization?.type ?? null,
    currency: organization?.currency ?? null,
    totalProjects: organization?.totalProjects ?? 0,
    projectsLoaded,
    projects: projects ?? [],
    financialIndicators,
    fundingTypes,
    latestReportUuid
  };
};
