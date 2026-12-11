import { camelCase, kebabCase } from "lodash";
import pluralize from "pluralize";

import { BaseModelNames, Entity, EntityName, ReportsModelNames, SingularEntityName } from "@/types/common";

export const pluralEntityName = (name: EntityName | SingularEntityName): EntityName =>
  pluralize.plural(name) as EntityName;
export const singularEntityName = (name: EntityName | SingularEntityName): SingularEntityName =>
  pluralize.singular(name) as SingularEntityName;

export const v3Entity = (entity?: Entity) => (entity == null ? undefined : v3EntityName(entity.entityName));
export const v3EntityName = (name: EntityName | SingularEntityName) => camelCase(pluralEntityName(name)) as EntityName;
export const getEntityEditPathSegment = (name: EntityName | SingularEntityName | string) =>
  kebabCase(v3EntityName(name as EntityName | SingularEntityName));
export const isProjectPitchesEntityName = (name?: string | null): boolean => {
  if (name == null || name === "") return false;
  const normalizedName = v3EntityName(name as EntityName | SingularEntityName) as string;
  return normalizedName === "projectPitches";
};

export const ReportModelNameToBaseModel = (reportModelName: ReportsModelNames, singular?: boolean) => {
  const mapping: any = {
    "project-report": singular ? "project" : "projects",
    "project-reports": singular ? "project" : "projects",

    "site-report": singular ? "site" : "sites",
    "site-reports": singular ? "site" : "sites",

    "nursery-report": singular ? "nursery" : "nurseries",
    "nursery-reports": singular ? "nursery" : "nurseries"
  };

  return mapping[reportModelName] as BaseModelNames;
};

export const getEntityDetailPageLink = (entityName: EntityName, uuid: string, tab?: string) =>
  `${entityName.includes("report") ? "/reports" : ""}/${singularEntityName(entityName)}/${uuid}${
    tab == null || tab === "" ? "" : `?tab=${tab}`
  }`;

export const getEntityEditPageLink = (entityName: EntityName | SingularEntityName | string, uuid: string) =>
  `/entity/${getEntityEditPathSegment(entityName)}/edit/${uuid}?mode=edit&formStepId=summary`;

export const isEntityReport = (entityName: EntityName) => {
  return entityName.includes("report");
};

/**
 * Get entity status with respect to update request status.
 * @param entity Entity full resource
 * @returns combinedStatus
 */
export const getEntityCombinedStatus = (entity: any): string => {
  return entity.update_request_status != null &&
    entity.update_request_status !== "" &&
    entity.update_request_status !== "no-update"
    ? entity.update_request_status
    : entity.status;
};

export const getCurrentPathEntity = () => {
  const currentRoute = window.location.href + window.location.hash;
  if (currentRoute.includes("nursery")) return "nursery";
  if (currentRoute?.includes("site")) return "site";
  if (currentRoute?.includes("project")) return "project";
  return "";
};

export const isEntityAwaitingApproval = (status?: string | null, updateRequestStatus?: string | null): boolean => {
  return status === "pending-approval" || updateRequestStatus === "pending-approval";
};

export const canEntityHaveChangeRequest = (status?: string | null): boolean =>
  status === "approved" || status === "information-required";

/** Overview status tags show the change request status instead of the entity's while it is in review. */
export const getOverviewStatus = (status?: string | null, updateRequestStatus?: string | null) =>
  updateRequestStatus === "pending-approval" || updateRequestStatus === "information-required"
    ? updateRequestStatus
    : status;

const ENTITY_DRAFT_STATUSES = new Set(["draft", "draft", "due"]);

export const isEntityDraftInProgress = (status: string | null | undefined, isSetupComplete: boolean) =>
  status != null && ENTITY_DRAFT_STATUSES.has(status) && !isSetupComplete;

export const getEntitySetupButtonLabel = (
  translate: (message: string) => string,
  status: string | null | undefined,
  isSetupComplete: boolean
) => (isEntityDraftInProgress(status, isSetupComplete) ? translate("Continue") : translate("Edit"));
