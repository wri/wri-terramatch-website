import {
  EMPTY_REPORT_FILTERS,
  fromReportFilterUrl,
  ReportFilterState,
  toReportFilterUrl
} from "./reportFilter.constants";

describe("report filter URL conversion", () => {
  it("round trips the filters", () => {
    const filters: ReportFilterState = {
      reportTypes: ["project-report", "site-report"],
      statuses: ["due", "draft"],
      updateStatuses: ["information-required"],
      dueMonth: "6",
      dueYear: "2025",
      dueDateFrom: "",
      dueDateTo: ""
    };

    expect(fromReportFilterUrl(toReportFilterUrl(filters))).toEqual(filters);
  });

  it("leaves empty filters out of the URL", () => {
    expect(Object.values(toReportFilterUrl(EMPTY_REPORT_FILTERS)).flat()).toEqual([]);
  });

  it("ignores report types it doesn't know", () => {
    const url = { ...toReportFilterUrl(EMPTY_REPORT_FILTERS), reportType: ["site-report", "not-a-report"] };

    expect(fromReportFilterUrl(url).reportTypes).toEqual(["site-report"]);
  });
});
