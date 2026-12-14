import { EntityFullDto } from "@/connections/Entity";
import { FormModelType } from "@/connections/Form";
import { FormFieldsProvider } from "@/context/wizardForm.provider";
import { EntityName } from "@/types/common";
import {
  FormAnalyticsEntity,
  Ga4EventParams,
  getFormAnalyticsContext,
  ReportEventName,
  trackReportEvent
} from "@/utils/ga4";

import { toAnalyticsSectionName } from "./formSectionAnalytics";
import { PageContext } from "./pageContext";

/** GA4 entity_type values for reports. Disturbance and SRP use the same kebab-case as the index/report routes. */
export type ReportEntityType =
  | "project-report"
  | "site-report"
  | "nursery-report"
  | "financial-report"
  | "disturbance-report"
  | "srp-report";
export type ReportUserRole = "admin" | "project-developer";

export type { PageContext };
export {
  ACCORDION_CONTEXT_REPORT_DETAILS,
  ACCORDION_CONTEXT_REPORTING_PERIOD_GROUP,
  PAGE_CONTEXT_REPORT_OVERVIEW,
  PAGE_CONTEXT_REPORTS_INDEX,
  REPORT_OPENED_ENTRY_POINT_INDEX_ROW_ACTION
} from "./pageContext";
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const REPORT_MODEL_TYPES: Partial<Record<FormModelType, ReportEntityType>> = {
  projectReports: "project-report",
  siteReports: "site-report",
  nurseryReports: "nursery-report",
  financialReports: "financial-report",
  disturbanceReports: "disturbance-report",
  srpReports: "srp-report"
};

const REPORT_ENTITY_NAMES: Partial<Record<EntityName, ReportEntityType>> = {
  "project-reports": "project-report",
  "site-reports": "site-report",
  "nursery-reports": "nursery-report",
  "financial-reports": "financial-report",
  "disturbance-reports": "disturbance-report",
  "srp-reports": "srp-report"
};

const ADMIN_REPORT_RESOURCES: Record<string, ReportEntityType> = {
  projectReport: "project-report",
  siteReport: "site-report",
  nurseryReport: "nursery-report",
  financialReport: "financial-report",
  disturbanceReport: "disturbance-report",
  srpReport: "srp-report"
};

export const resolveReportEntityTypeFromAdminResource = (resource?: string | null): ReportEntityType | null => {
  if (resource == null) return null;
  return ADMIN_REPORT_RESOURCES[resource] ?? null;
};

export const resolveReportEntityType = (model?: FormModelType | null): ReportEntityType | null => {
  if (model == null) return null;
  return REPORT_MODEL_TYPES[model] ?? null;
};

export const resolveReportEntityTypeFromEntityName = (entityName?: EntityName | null): ReportEntityType | null => {
  if (entityName == null) return null;
  return REPORT_ENTITY_NAMES[entityName] ?? null;
};

export const getAnalyticsUserRole = (): ReportUserRole => {
  if (typeof window === "undefined") return "project-developer";

  const href = window.location.href;
  return href.includes("/admin/") || href.includes("/admin#") ? "admin" : "project-developer";
};

export const isReportReopenedStatus = (status?: string | null): boolean =>
  status === "draft" || status === "information-required";

// Disturbance reports are created in draft, so a draft that has never been saved is still a first open.
export const isReportReopened = ({
  status,
  createdAt,
  updatedAt
}: Pick<EntityFullDto, "status" | "createdAt" | "updatedAt">): boolean =>
  isReportReopenedStatus(status) && (status !== "draft" || updatedAt !== createdAt);

const isUuid = (value: string): boolean => UUID_PATTERN.test(value);

/** GA4 section name of the review step, sent in English whatever the UI language. */
export const REVIEW_SECTION_NAME = "Review Details";

export const resolveReportSectionName = (fieldsProvider: FormFieldsProvider, stepId: string): string => {
  const title = toAnalyticsSectionName(fieldsProvider.step(stepId)?.title);
  return title === "" || isUuid(title) ? "" : title;
};

/** form_type, framework and cohort of a report, for the report events that carry its form context. */
export const getReportFormContext = (report?: FormAnalyticsEntity | null) => getFormAnalyticsContext("report", report);

type ReportAnalyticsContext = {
  entityType: ReportEntityType;
  entityId: string;
  userRole?: ReportUserRole;
};

export const trackReportAnalyticsEvent = (
  eventName: ReportEventName,
  { entityType, entityId, userRole, ...params }: ReportAnalyticsContext & Ga4EventParams
): void => {
  if (entityId == null || entityId === "") return;

  trackReportEvent(eventName, {
    entity_type: entityType,
    entity_id: entityId,
    user_role: userRole,
    ...params
  });
};
