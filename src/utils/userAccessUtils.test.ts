import { ReportingFrameworkDto } from "@/generated/v3/entityService/entityServiceSchemas";

import { getFrameworkNavSections } from "./userAccessUtils";

const buildFramework = (slug: string, forms: Partial<ReportingFrameworkDto> = {}): ReportingFrameworkDto => ({
  uuid: `${slug}-uuid`,
  name: slug,
  slug,
  projectFormUuid: null,
  projectReportFormUuid: null,
  siteFormUuid: null,
  siteReportFormUuid: null,
  nurseryFormUuid: null,
  nurseryReportFormUuid: null,
  financialReportFormUuid: null,
  disturbanceReportFormUuid: null,
  totalProjectsCount: 0,
  ...forms
});

const FRAMEWORKS = [
  buildFramework("terrafund", {
    siteFormUuid: "site-form",
    nurseryFormUuid: "nursery-form",
    projectReportFormUuid: "project-report-form"
  }),
  buildFramework("ppc", { siteFormUuid: "site-form", siteReportFormUuid: "site-report-form" }),
  buildFramework("no-forms")
];

describe("getFrameworkNavSections", () => {
  it("hides every section when the user has no frameworks", () => {
    expect(getFrameworkNavSections([], FRAMEWORKS)).toEqual({
      hasSites: false,
      hasNurseries: false,
      hasReports: false
    });
  });

  it("hides every section while the reporting frameworks are not loaded", () => {
    expect(getFrameworkNavSections([{ name: "TerraFund", slug: "terrafund" }], undefined)).toEqual({
      hasSites: false,
      hasNurseries: false,
      hasReports: false
    });
  });

  it("shows only the sections the user's frameworks define forms for", () => {
    expect(getFrameworkNavSections([{ name: "PPC", slug: "ppc" }], FRAMEWORKS)).toEqual({
      hasSites: true,
      hasNurseries: false,
      hasReports: true
    });
  });

  it("combines the sections of all the user's frameworks", () => {
    const userFrameworks = [
      { name: "PPC", slug: "ppc" },
      { name: "TerraFund", slug: "terrafund" }
    ];
    expect(getFrameworkNavSections(userFrameworks, FRAMEWORKS)).toEqual({
      hasSites: true,
      hasNurseries: true,
      hasReports: true
    });
  });

  it("ignores frameworks without any forms", () => {
    expect(getFrameworkNavSections([{ name: "No forms", slug: "no-forms" }], FRAMEWORKS)).toEqual({
      hasSites: false,
      hasNurseries: false,
      hasReports: false
    });
  });
});
