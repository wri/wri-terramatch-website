import {
  COMPLETED_DATA_CRITERIA_ID,
  ESTIMATED_AREA_CRITERIA_ID,
  OVERLAPPING_CRITERIA_ID,
  PLANT_START_DATE_CRITERIA_ID,
  WITHIN_COUNTRY_CRITERIA_ID
} from "@/types/validation";

export const VALIDATION_CHECK_CATEGORIES = [
  "geometry",
  "dataCompleteness",
  "goalReconciliation",
  "siteReportReconciliation"
] as const;

export type ValidationCheckCategory = (typeof VALIDATION_CHECK_CATEGORIES)[number];

export type ValidationCheckType = "blocker" | "flag";

type ValidationCheckDefinition = {
  criteriaId: number | null;
  category: ValidationCheckCategory;
  type: ValidationCheckType;
};

export const VALIDATION_CHECKS = {
  overlap: { criteriaId: OVERLAPPING_CRITERIA_ID, category: "geometry", type: "blocker" },
  selfIntersection: { criteriaId: 4, category: "geometry", type: "blocker" },
  coordinateSystem: { criteriaId: 5, category: "geometry", type: "blocker" },
  sizeLimit: { criteriaId: 6, category: "geometry", type: "blocker" },
  spike: { criteriaId: 8, category: "geometry", type: "blocker" },
  geometryType: { criteriaId: 10, category: "geometry", type: "blocker" },
  withinCountry: { criteriaId: WITHIN_COUNTRY_CRITERIA_ID, category: "geometry", type: "flag" },
  requiredAttributes: { criteriaId: COMPLETED_DATA_CRITERIA_ID, category: "dataCompleteness", type: "blocker" },
  plantStartDate: { criteriaId: PLANT_START_DATE_CRITERIA_ID, category: "dataCompleteness", type: "blocker" },
  totalArea: { criteriaId: ESTIMATED_AREA_CRITERIA_ID, category: "goalReconciliation", type: "flag" },
  restorationPractice: { criteriaId: null, category: "goalReconciliation", type: "flag" },
  landUse: { criteriaId: null, category: "goalReconciliation", type: "flag" },
  treeDensity: { criteriaId: null, category: "goalReconciliation", type: "flag" },
  siteReportTrees: { criteriaId: null, category: "siteReportReconciliation", type: "flag" }
} as const satisfies Record<string, ValidationCheckDefinition>;

export type ValidationCheckKey = keyof typeof VALIDATION_CHECKS;

export const VALIDATION_CHECK_KEYS = Object.keys(VALIDATION_CHECKS) as ValidationCheckKey[];
