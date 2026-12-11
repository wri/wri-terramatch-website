import { MyOrganisationConnection } from "@/connections/Organisation";
import { ReportingFrameworkDto } from "@/generated/v3/entityService/entityServiceSchemas";

export interface UserFramework {
  name: string;
  slug: string;
}

export interface User {
  uuid?: string;
  roles?: string[];
  frameworks?: UserFramework[];
}

const REPORT_FORM_FIELDS = [
  "disturbanceReportFormUuid",
  "financialReportFormUuid",
  "nurseryReportFormUuid",
  "projectReportFormUuid",
  "siteReportFormUuid"
] as const;

interface FrameworkNavSections {
  hasSites: boolean;
  hasNurseries: boolean;
  hasReports: boolean;
}

export const getFrameworkNavSections = (
  userFrameworks: UserFramework[] | undefined,
  reportingFrameworks: ReportingFrameworkDto[] | undefined
): FrameworkNavSections => {
  const userSlugs = new Set(userFrameworks?.map(({ slug }) => slug) ?? []);
  const frameworks = (reportingFrameworks ?? []).filter(({ slug }) => slug != null && userSlugs.has(slug));

  return {
    hasSites: frameworks.some(({ siteFormUuid }) => siteFormUuid != null),
    hasNurseries: frameworks.some(({ nurseryFormUuid }) => nurseryFormUuid != null),
    hasReports: frameworks.some(framework => REPORT_FORM_FIELDS.some(field => framework[field] != null))
  };
};

/**
 * Users whose organisation is still pending approval may only reach their organisation page and the
 * opportunities page (which explains that funding programmes unlock once the organisation is approved).
 */
export const isOrgPendingApproval = (myOrg: MyOrganisationConnection | undefined) =>
  myOrg?.organisation?.status === "pending-approval";

export const checkUserAccess = (
  user: User | undefined,
  projectFrameworkKey: string | null | undefined,
  backendHasAccess?: boolean
): boolean => {
  if (user == null) {
    return false;
  }

  const roles = user.roles ?? [];

  if (roles.some(role => role.startsWith("admin"))) return true;

  if (roles.includes("government")) {
    return false;
  }

  if (roles.includes("funder")) {
    if (projectFrameworkKey == null) {
      return false;
    }

    const userFrameworkSlugs = user.frameworks?.map(f => f.slug) ?? [];
    return userFrameworkSlugs.includes(projectFrameworkKey);
  }

  if (backendHasAccess !== undefined) {
    return backendHasAccess;
  }

  return false;
};

export const getBlurTextType = (user: User | undefined, isAllowed: boolean) => {
  if (isAllowed) {
    return null;
  }

  if (user !== null) {
    return "textForLoggedUser";
  }

  return "textForNotLoggedUser";
};
