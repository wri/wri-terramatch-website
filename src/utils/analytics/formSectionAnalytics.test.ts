import { FieldErrors } from "react-hook-form";

import { FormSectionEventName } from "@/utils/ga4";

import { extractErrorType, resolveFormSectionEntityType, trackFormSectionAnalyticsEvent } from "./formSectionAnalytics";

describe("formSectionAnalytics", () => {
  const gtag = jest.fn();
  const dataLayer: Record<string, unknown>[] = [];

  beforeEach(() => {
    gtag.mockClear();
    dataLayer.length = 0;
    window.gtag = gtag;
    window.dataLayer = dataLayer;
  });

  afterEach(() => {
    delete window.gtag;
    delete window.dataLayer;
  });

  describe("resolveFormSectionEntityType", () => {
    it("maps establishment and report models to GA4 entity types", () => {
      expect(resolveFormSectionEntityType("projects")).toBe("project");
      expect(resolveFormSectionEntityType("sites")).toBe("site");
      expect(resolveFormSectionEntityType("nurseries")).toBe("nursery");
      expect(resolveFormSectionEntityType("projectReports")).toBe("project-report");
      expect(resolveFormSectionEntityType("siteReports")).toBe("site-report");
      expect(resolveFormSectionEntityType("nurseryReports")).toBe("nursery-report");
      expect(resolveFormSectionEntityType("financialReports")).toBe("financial-report");
    });

    it("returns null for untracked models", () => {
      expect(resolveFormSectionEntityType("organisations")).toBeNull();
      expect(resolveFormSectionEntityType("projectPitches")).toBeNull();
      expect(resolveFormSectionEntityType(null)).toBeNull();
    });
  });

  describe("extractErrorType", () => {
    it("prefers the react-hook-form error type", () => {
      const errors: FieldErrors = {
        projectName: { type: "required", message: "Project name is required" }
      };

      expect(extractErrorType(errors)).toBe("required");
    });

    it("never sends field names, messages or unrecognized codes", () => {
      expect(extractErrorType({})).toBeUndefined();
      expect(extractErrorType({ siteName: {} })).toBeUndefined();
      expect(extractErrorType({ siteName: { type: "", message: "Untrusted input" } })).toBeUndefined();
      expect(extractErrorType({ siteName: { type: "Untrusted input" } })).toBeUndefined();
    });
  });

  describe("trackFormSectionAnalyticsEvent", () => {
    const events: FormSectionEventName[] = ["section_started", "section_completed", "section_error_triggered"];

    it.each(events)("forwards the report context once for %s", event => {
      trackFormSectionAnalyticsEvent(event, {
        entityType: "nursery-report",
        entityId: "report",
        entity: {
          uuid: "report",
          frameworkKey: null,
          analyticsFrameworkKey: "terrafund-enterprises",
          cohort: "terrafund-cohort-3"
        },
        sectionName: "Progress",
        formStepId: "step"
      });

      expect(dataLayer).toHaveLength(1);
      expect(dataLayer[0]).toMatchObject({
        event,
        form_type: "report",
        framework: "terrafund-enterprises",
        cohort: "terrafund-cohort-3"
      });
    });

    it("uses the current profile's project key only when the entity key is missing", () => {
      const section = { entityType: "site", entityId: "site", sectionName: "Overview", formStepId: "step" } as const;
      const entity = { uuid: "site", analyticsFrameworkKey: "ppc", frameworkKey: null };
      trackFormSectionAnalyticsEvent("section_started", { ...section, entity });
      trackFormSectionAnalyticsEvent("section_completed", { ...section, entity: { ...entity, frameworkKey: "hbf" } });
      trackFormSectionAnalyticsEvent("section_started", { ...section, entityId: "other", entity });
      expect(dataLayer.map(({ framework }) => framework)).toEqual(["ppc", "hbf", undefined]);
    });

    it("sends GA4 events through gtag and dataLayer aligned with ga4.ts", () => {
      trackFormSectionAnalyticsEvent("section_started", {
        entityType: "project",
        entityId: "project-uuid",
        sectionName: "Project Overview",
        formStepId: "step-123",
        entity: { uuid: "project-uuid", frameworkKey: "terrafund", cohort: "terrafund-landscapes" }
      });

      expect(gtag).toHaveBeenCalledWith("event", "section_started", {
        form_type: "profile",
        entity_type: "project",
        entity_id: "project-uuid",
        section_name: "Project Overview",
        form_step_id: "step-123",
        framework: "terrafund",
        cohort: "terrafund-landscapes"
      });
      expect(dataLayer).toContainEqual({
        event: "section_started",
        form_type: "profile",
        entity_type: "project",
        entity_id: "project-uuid",
        section_name: "Project Overview",
        form_step_id: "step-123",
        framework: "terrafund",
        cohort: "terrafund-landscapes"
      });
    });

    it("includes optional error_type for validation events", () => {
      trackFormSectionAnalyticsEvent("section_error_triggered", {
        entityType: "site",
        entityId: "site-uuid",
        sectionName: "Site Overview",
        formStepId: "step-456",
        errorType: "required"
      });

      expect(gtag).toHaveBeenCalledWith("event", "section_error_triggered", {
        form_type: "profile",
        entity_type: "site",
        entity_id: "site-uuid",
        section_name: "Site Overview",
        form_step_id: "step-456",
        error_type: "required"
      });
    });

    it("no-ops gtag when unavailable but still pushes to dataLayer", () => {
      delete window.gtag;

      trackFormSectionAnalyticsEvent("section_completed", {
        entityType: "nursery",
        entityId: "nursery-uuid",
        sectionName: "Nursery Details",
        formStepId: "step-789"
      });

      expect(gtag).not.toHaveBeenCalled();
      expect(dataLayer).toContainEqual({
        event: "section_completed",
        form_type: "profile",
        entity_type: "nursery",
        entity_id: "nursery-uuid",
        section_name: "Nursery Details",
        form_step_id: "step-789"
      });
    });
  });
});
