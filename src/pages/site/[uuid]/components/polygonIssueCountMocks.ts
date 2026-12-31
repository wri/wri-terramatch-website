import type { ValidationCheckKey } from "@/constants/validationChecks";

/** TODO (TM-4442): placeholder counts; replace them when the backend returns polygon counts per check. */
export const MOCKED_ISSUE_COUNTS: Record<ValidationCheckKey, number> = {
  overlap: 2,
  selfIntersection: 0,
  coordinateSystem: 0,
  sizeLimit: 0,
  spike: 1,
  geometryType: 0,
  withinCountry: 0,
  requiredAttributes: 1,
  plantStartDate: 0,
  totalArea: 2,
  restorationPractice: 3,
  landUse: 2,
  treeDensity: 1,
  siteReportTrees: 0
};
