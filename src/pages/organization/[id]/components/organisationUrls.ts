import { STEP_QUERY_PARAM } from "@/components/extensive/WizardForm/useFormNavigation";
import { REPORTS_INDEX_PATH } from "@/pages/reports/reportIndex.utils";

export const getOrganisationEditUrl = (organisationUuid: string, stepId?: string) =>
  stepId == null
    ? `/organization/${organisationUuid}/edit`
    : `/organization/${organisationUuid}/edit?${STEP_QUERY_PARAM}=${encodeURIComponent(stepId)}`;

export const ORGANISATION_PROJECTS_URL = "/my-projects";

export const FOCUS_FIELD_QUERY_PARAM = "field";

export const getOrganisationFinancialReportsUrl = (organisationUuid: string) =>
  `${REPORTS_INDEX_PATH}?${new URLSearchParams({
    view: organisationUuid,
    tab: "additional-reports",
    reportType: "financial-report"
  }).toString()}`;
