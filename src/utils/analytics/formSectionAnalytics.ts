import { FieldErrors } from "react-hook-form";

import { FormModelType } from "@/connections/Form";
import {
  FormAnalyticsEntity,
  FormSectionEventName,
  Ga4FormType,
  getFormAnalyticsContext,
  getFormSectionAnalyticsContext,
  MetricsCardEntityType,
  trackFormSectionEvent
} from "@/utils/ga4";

export type FormSectionEntityType = "project" | "site" | "nursery" | MetricsCardEntityType;

const TRACKED_ENTITY_TYPES: Partial<Record<FormModelType, FormSectionEntityType>> = {
  projects: "project",
  sites: "site",
  nurseries: "nursery",
  projectReports: "project-report",
  siteReports: "site-report",
  nurseryReports: "nursery-report",
  financialReports: "financial-report"
};

export const resolveFormSectionEntityType = (model?: FormModelType | null): FormSectionEntityType | null => {
  if (model == null) return null;
  return TRACKED_ENTITY_TYPES[model] ?? null;
};

const PROFILE_ENTITY_TYPES: FormSectionEntityType[] = ["project", "site", "nursery"];

const toFormType = (entityType: FormSectionEntityType): Ga4FormType =>
  PROFILE_ENTITY_TYPES.includes(entityType) ? "profile" : "report";

const SECTION_NUMBER_PREFIX = /^\d+\.\s+/;

/** The GA4 section name of a form step: its title without the leading number ("1. General Progress" → "General Progress"). */
export const toAnalyticsSectionName = (title?: string | null): string =>
  (title ?? "").trim().replace(SECTION_NUMBER_PREFIX, "");

export const extractErrorType = (errors: FieldErrors): string | undefined => {
  const [firstFieldName] = Object.keys(errors);
  if (firstFieldName == null) return undefined;

  const fieldError = errors[firstFieldName];
  if (fieldError == null || typeof fieldError !== "object") return firstFieldName;

  if ("type" in fieldError && fieldError.type != null) return String(fieldError.type);
  if ("message" in fieldError && fieldError.message != null) return String(fieldError.message);

  return firstFieldName;
};

export const trackFormSectionAnalyticsEvent = (
  eventName: FormSectionEventName,
  {
    entityType,
    entityId,
    sectionName,
    formStepId,
    errorType,
    entity
  }: {
    entityType: FormSectionEntityType;
    entityId?: string | null;
    sectionName: string;
    formStepId: string;
    errorType?: string | null;
    entity?: FormAnalyticsEntity | null;
  }
): void => {
  trackFormSectionEvent(eventName, {
    ...getFormSectionAnalyticsContext({
      entityType,
      entityId,
      sectionName,
      formStepId,
      errorType
    }),
    ...getFormAnalyticsContext(toFormType(entityType), entity)
  });
};
