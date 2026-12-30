import { FieldErrors } from "react-hook-form";

import { FormModelType } from "@/connections/Form";
import {
  FormAnalyticsEntity,
  FormSectionEventName,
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

const SECTION_NUMBER_PREFIX = /^\d+\.\s+/;

/** The GA4 section name of a form step: its title without the leading number ("1. General Progress" → "General Progress"). */
export const toAnalyticsSectionName = (title?: string | null): string =>
  (title ?? "").trim().replace(SECTION_NUMBER_PREFIX, "");

const VALIDATION_CODES = new Set([
  "required",
  "min",
  "max",
  "minLength",
  "maxLength",
  "pattern",
  "validate",
  "typeError",
  "oneOf",
  "notOneOf",
  "length",
  "matches",
  "email",
  "url",
  "integer",
  "positive",
  "negative",
  "nullable",
  "optionality"
]);

export const extractErrorType = (errors: FieldErrors): string | undefined => {
  const code = Object.values(errors)[0]?.type;
  return typeof code === "string" && VALIDATION_CODES.has(code) ? code : undefined;
};

export const trackFormSectionAnalyticsEvent = (
  eventName: FormSectionEventName,
  {
    entity,
    ...section
  }: {
    entity?: FormAnalyticsEntity;
    entityType: FormSectionEntityType;
    entityId?: string | null;
    sectionName: string;
    formStepId: string;
    errorType?: string | null;
  }
): void => {
  const { entityType } = section;
  const isProfile = entityType === "project" || entityType === "site" || entityType === "nursery";
  trackFormSectionEvent(eventName, {
    ...getFormAnalyticsContext(isProfile ? "profile" : "report", section.entityId, entity),
    ...getFormSectionAnalyticsContext(section)
  });
};
