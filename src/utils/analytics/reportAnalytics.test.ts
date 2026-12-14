import { renderHook } from "@testing-library/react";

import { FormFieldsProvider } from "@/context/wizardForm.provider";
import { useReportEditOpened } from "@/hooks/useReportEditOpened";
import { useReportOverviewOpened } from "@/hooks/useReportOverviewOpened";
import { FormAnalyticsEntity, ReportEventName } from "@/utils/ga4";

import {
  getAnalyticsUserRole,
  isReportReopenedStatus,
  ReportEntityType,
  resolveReportEntityType,
  resolveReportEntityTypeFromEntityName,
  resolveReportSectionName,
  trackReportAnalyticsEvent
} from "./reportAnalytics";

describe("reportAnalytics", () => {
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

  describe("resolveReportEntityType", () => {
    it("maps tracked report models to GA4 entity types", () => {
      expect(resolveReportEntityType("projectReports")).toBe("project-report");
      expect(resolveReportEntityType("siteReports")).toBe("site-report");
      expect(resolveReportEntityType("nurseryReports")).toBe("nursery-report");
      expect(resolveReportEntityType("financialReports")).toBe("financial-report");
      expect(resolveReportEntityType("disturbanceReports")).toBe("disturbance-report");
      expect(resolveReportEntityType("srpReports")).toBe("srp-report");
    });

    it("returns null for non-report models", () => {
      expect(resolveReportEntityType("projects")).toBeNull();
    });
  });

  describe("resolveReportEntityTypeFromEntityName", () => {
    it("maps kebab-case report entity names", () => {
      expect(resolveReportEntityTypeFromEntityName("project-reports")).toBe("project-report");
      expect(resolveReportEntityTypeFromEntityName("financial-reports")).toBe("financial-report");
      expect(resolveReportEntityTypeFromEntityName("disturbance-reports")).toBe("disturbance-report");
      expect(resolveReportEntityTypeFromEntityName("srp-reports")).toBe("srp-report");
    });
  });

  describe("getAnalyticsUserRole", () => {
    const originalHref = window.location.href;

    afterEach(() => {
      window.history.replaceState({}, "", originalHref);
    });

    it("derives admin role from admin URLs", () => {
      window.history.replaceState({}, "", "/admin#/projectReport/123");
      expect(getAnalyticsUserRole()).toBe("admin");
    });

    it("derives project-developer role outside admin URLs", () => {
      window.history.replaceState({}, "", "/entity/project-reports/edit/123");
      expect(getAnalyticsUserRole()).toBe("project-developer");
    });
  });

  describe("isReportReopenedStatus", () => {
    it("identifies in-progress report statuses", () => {
      expect(isReportReopenedStatus("draft")).toBe(true);
      expect(isReportReopenedStatus("information-required")).toBe(true);
      expect(isReportReopenedStatus("due")).toBe(false);
      expect(isReportReopenedStatus("pending-approval")).toBe(false);
    });
  });

  describe("resolveReportSectionName", () => {
    const fieldsProvider = {
      step: (stepId: string) => ({
        id: stepId,
        title: stepId === "step-uuid" ? null : "Project Overview"
      })
    } as FormFieldsProvider;

    it("returns canonical section titles and avoids raw UUIDs", () => {
      expect(resolveReportSectionName(fieldsProvider, "overview-step")).toBe("Project Overview");
      expect(resolveReportSectionName(fieldsProvider, "step-uuid")).toBe("");
    });
  });

  it("waits for the matching edit record and tracks each opening once across refreshes", () => {
    const first = {
      uuid: "first",
      frameworkKey: "ppc",
      cohort: "cohort-1",
      status: "information-required",
      createdAt: "2026-01-01",
      updatedAt: "2026-01-02"
    } as const;
    const second = { ...first, uuid: "second", status: "due", frameworkKey: "hbf", cohort: null } as const;
    const initialProps: { id: string; entity: typeof first | typeof second } = { id: "first", entity: first };
    const { rerender } = renderHook(({ id, entity }) => useReportEditOpened("project-reports", id, entity), {
      initialProps
    });
    rerender({ id: "first", entity: { ...first } });
    rerender({ id: "second", entity: first });
    rerender({ id: "second", entity: second });

    expect(dataLayer.map(({ event, entity_id, framework, cohort }) => [event, entity_id, framework, cohort])).toEqual([
      ["report_opened", "first", "ppc", "cohort-1"],
      ["report_reopened", "first", "ppc", "cohort-1"],
      ["report_opened", "second", "hbf", undefined]
    ]);
  });

  it("tracks an overview once per UUID across refreshes and clears missing values", () => {
    const first: FormAnalyticsEntity & { uuid: string } = {
      uuid: "first",
      frameworkKey: "terrafund-non-profits",
      cohort: "terrafund-cohort-2"
    };
    const { rerender } = renderHook(
      entity => useReportOverviewOpened(entity.uuid === "first" ? "site-report" : "financial-report", entity),
      { initialProps: first }
    );
    rerender({ ...first });
    rerender({ uuid: "second", frameworkKey: null, analyticsFrameworkKey: "terrafund-enterprises" });
    rerender({ uuid: "second", frameworkKey: null, analyticsFrameworkKey: "terrafund-enterprises" });

    expect(dataLayer).toHaveLength(2);
    expect(dataLayer[0]).toMatchObject({ framework: first.frameworkKey, cohort: first.cohort });
    expect(dataLayer[1]).toMatchObject({ event: "report_opened", entity_id: "second", form_type: "report" });
    expect(dataLayer[1]).toHaveProperty("cohort", undefined);
    expect(dataLayer[1]).toHaveProperty("framework", "terrafund-enterprises");
    expect(gtag).toHaveBeenCalledTimes(2);
  });

  it("keeps the event without attributing a stale entity or guessing an unresolved framework", () => {
    const context = { entityId: "second", entityType: "financial-report" } as const;
    trackReportAnalyticsEvent("report_approved", {
      ...context,
      entity: { uuid: "first", frameworkKey: null, analyticsFrameworkKey: "ppc", cohort: "old" }
    });
    trackReportAnalyticsEvent("report_needs_more_info", {
      ...context,
      entity: { uuid: "second", frameworkKey: null, analyticsFrameworkKey: null }
    });
    expect(dataLayer).toHaveLength(2);
    for (const push of dataLayer) {
      expect(push).toMatchObject({ entity_id: "second", framework: undefined, cohort: undefined });
    }
  });

  const events: ReportEventName[] = [
    "report_opened",
    "report_reopened",
    "report_submitted",
    "report_save_exited",
    "report_approved",
    "report_needs_more_info",
    "review_page_viewed",
    "form_nav_clicked",
    "feedback_banner_displayed"
  ];

  it.each(events)("sends only the expected form context once for %s", event => {
    const entity = {
      uuid: "uuid",
      frameworkKey: null,
      analyticsFrameworkKey: "future-key",
      cohort: "cohort-2",
      name: "Untrusted input"
    };
    const context = { entity, entityId: "uuid", entityType: "srp-report" } as const;
    trackReportAnalyticsEvent(event, context);

    expect(dataLayer).toHaveLength(1);
    expect(dataLayer[0]).toMatchObject({ event, form_type: "report", framework: "future-key", cohort: "cohort-2" });
    expect(gtag).toHaveBeenCalledWith("event", event, {
      entity_id: "uuid",
      entity_type: "srp-report",
      form_type: "report",
      framework: "future-key",
      cohort: "cohort-2"
    });

    trackReportAnalyticsEvent("accordion_expanded", context);
    for (const key of ["form_type", "framework", "cohort"]) {
      expect(dataLayer[1]).toHaveProperty(key, undefined);
    }
  });

  describe("trackReportAnalyticsEvent", () => {
    it("sends GA4 report events through gtag and dataLayer", () => {
      trackReportAnalyticsEvent("report_opened", {
        entityType: "project-report" as ReportEntityType,
        entityId: "report-uuid",
        userRole: "project-developer",
        page_context: "report_overview"
      });

      expect(gtag).toHaveBeenCalledWith("event", "report_opened", {
        form_type: "report",
        entity_type: "project-report",
        entity_id: "report-uuid",
        user_role: "project-developer",
        page_context: "report_overview"
      });
      expect(dataLayer).toContainEqual({
        event: "report_opened",
        form_type: "report",
        entity_type: "project-report",
        entity_id: "report-uuid",
        user_role: "project-developer",
        page_context: "report_overview"
      });
    });

    it("omits optional params when they are blank", () => {
      trackReportAnalyticsEvent("report_opened", {
        entityType: "project-report" as ReportEntityType,
        entityId: "report-uuid",
        userRole: "project-developer",
        page_context: "report_overview",
        entry_point: ""
      });

      expect(gtag).toHaveBeenCalledWith("event", "report_opened", {
        form_type: "report",
        entity_type: "project-report",
        entity_id: "report-uuid",
        user_role: "project-developer",
        page_context: "report_overview"
      });
    });

    it("does not send events when entity context is missing", () => {
      trackReportAnalyticsEvent("report_opened", {
        entityType: "project-report" as ReportEntityType,
        entityId: "",
        userRole: "project-developer"
      });

      expect(gtag).not.toHaveBeenCalled();
      expect(dataLayer).toHaveLength(0);
    });

    it("includes section navigation parameters", () => {
      trackReportAnalyticsEvent("form_nav_clicked", {
        entityType: "site-report" as ReportEntityType,
        entityId: "report-uuid",
        userRole: "admin",
        target_section: "Site Overview",
        current_section: "Planting Progress"
      });

      expect(gtag).toHaveBeenCalledWith("event", "form_nav_clicked", {
        form_type: "report",
        entity_type: "site-report",
        entity_id: "report-uuid",
        user_role: "admin",
        target_section: "Site Overview",
        current_section: "Planting Progress"
      });
    });
  });
});
