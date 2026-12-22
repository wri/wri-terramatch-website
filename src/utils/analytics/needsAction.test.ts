import { createEntityIndexAnalytics } from "./entityIndexAnalytics";
import { getNeedsActionChange } from "./needsActionTracking";
import { trackIndexFiltersChanged } from "./reportsIndexAnalytics";

const empty = { status: [], change_request_status: [] };
const preset = { status: ["approved"], change_request_status: ["information-required"] };
const reports = { status: "", change_request_status: "", report_type: "site-report", due_date: "" };
const filteredReports = { ...reports, status: "approved", change_request_status: "information-required" };

beforeEach(() => {
  window.dataLayer = [];
});

const expectEvent = (context: string, field: string, action: string, count: number, value?: string) => {
  expect(window.dataLayer).toHaveLength(1);
  expect(window.dataLayer?.[0]).toMatchObject({
    event: "index_filter_applied",
    page_context: context,
    filter_field: field,
    filter_action: action,
    filter_value: value,
    active_filter_count: count,
    is_default_filter: false
  });
};

describe.each(["sites_index", "project_sites_tab", "nurseries_index", "project_nurseries_tab"] as const)(
  "Needs Action on %s",
  context => {
    const { trackFiltersChanged } = createEntityIndexAnalytics(context);

    it("replaces both status events and clears the previous value", () => {
      const previous = { ...empty, status: ["submitted"] };
      trackFiltersChanged({ previous: empty, next: previous, clearedAll: false });
      expectEvent(context, "status", "applied", 1, "submitted");
      window.dataLayer = [];
      trackFiltersChanged({ previous, next: preset, clearedAll: false, needsAction: "applied" });
      expectEvent(context, "needs_action", "applied", 2);
    });

    it("reports one removal when the Needs Action chip is removed", () => {
      trackFiltersChanged({
        previous: preset,
        next: empty,
        clearedAll: false,
        needsAction: getNeedsActionChange("quickFilter", true)
      });
      expectEvent(context, "needs_action", "removed", 0);
    });

    it("counts manual changes to both fields once and skips unchanged filters", () => {
      trackFiltersChanged({ previous: empty, next: preset, clearedAll: false });
      trackFiltersChanged({ previous: preset, next: preset, clearedAll: false });
      expectEvent(context, "status", "applied", 2, "approved");
    });

    it.each(["status", "change_request_status"] as const)("reports only removal of the %s chip", field => {
      trackFiltersChanged({
        previous: preset,
        next: { ...preset, [field]: [] },
        clearedAll: false,
        needsAction: getNeedsActionChange("filters", true)
      });
      expectEvent(context, field, "removed", 1);
    });

    it("keeps Clear all distinct", () => {
      trackFiltersChanged({ previous: preset, next: empty, clearedAll: true });
      expectEvent(context, "all", "cleared_all", 0);
    });
  }
);

describe("Reports filters", () => {
  const change = { previous: filteredReports, dateDimension: "due_date", clearedAll: false } as const;

  it("counts the existing report type on activation", () => {
    trackIndexFiltersChanged({ ...change, previous: reports, next: filteredReports, needsAction: "applied" });
    expectEvent("reports_index", "needs_action", "applied", 3);
  });

  it("sends only the status change when Apply also changes type and date", () => {
    const next = { ...reports, status: "submitted", report_type: "nursery-report", due_date: "2026" };
    const needsAction = getNeedsActionChange("filters", true);
    trackIndexFiltersChanged({ ...change, next, needsAction });
    expectEvent("reports_index", "status", "applied", 3, "submitted");
  });

  it("preserves report type when removing the preset", () => {
    trackIndexFiltersChanged({ ...change, next: reports, needsAction: "removed" });
    expectEvent("reports_index", "needs_action", "removed", 1);
  });

  it("reports manually selecting both fields as status", () => {
    trackIndexFiltersChanged({ ...change, previous: reports, next: filteredReports });
    expectEvent("reports_index", "status", "applied", 3, "approved");
  });

  it("counts zero after Clear all", () => {
    trackIndexFiltersChanged({ ...change, next: { ...reports, report_type: "" }, clearedAll: true });
    expectEvent("reports_index", "all", "cleared_all", 0);
  });
});

describe("Needs Action attribution", () => {
  it("attributes only direct interaction with the quick filter", () => {
    expect(getNeedsActionChange("quickFilter", false)).toBe("applied");
    expect(getNeedsActionChange("quickFilter", true)).toBe("removed");
    expect(getNeedsActionChange("filters", false)).toBeUndefined();
    expect(getNeedsActionChange("filters", true)).toBeUndefined();
    expect(getNeedsActionChange("clearAll", true)).toBeUndefined();
  });
});
