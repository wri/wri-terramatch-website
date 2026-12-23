import { pick, sumBy } from "lodash";

import { POLYGON_PENDING_APPROVAL } from "@/constants/polygonStatuses";
import type {
  SitePolygonLightDto,
  SitePolygonSelectionAttributes
} from "@/generated/v3/researchService/researchServiceSchemas";

import type { PolygonMetricTotals } from "../hooks/useProjectPolygonMetrics";

export type PolygonSelectionFilter = Partial<SitePolygonSelectionAttributes>;

const APPROVABLE_VALIDATION_STATUSES = ["passed", "partial"];

const SELECTION_FILTER_KEYS = [
  "polygonStatus",
  "validationStatus",
  "practice",
  "targetSys",
  "submissionCycle",
  "plantStartFrom",
  "plantStartTo",
  "calcAreaMin",
  "calcAreaMax",
  "hasOverlap",
  "hasDisturbance",
  "search",
  "searchFields"
] as const satisfies readonly (keyof SitePolygonSelectionAttributes)[];

type PolygonSelectionParams = {
  projectUuid: string;
  siteUuids: string[];
  filter: PolygonSelectionFilter;
  excludeUuids: string[];
};

export const toPolygonSelection = ({
  projectUuid,
  siteUuids,
  filter,
  excludeUuids
}: PolygonSelectionParams): SitePolygonSelectionAttributes => ({
  ...(siteUuids.length > 0 ? { siteUuids } : { projectUuids: [projectUuid] }),
  ...pick(filter, SELECTION_FILTER_KEYS),
  ...(excludeUuids.length > 0 ? { excludeUuids } : {})
});

export const toApprovableFilter = <Filter extends PolygonSelectionFilter>(filter: Filter): Filter | null => {
  const { polygonStatus, validationStatus } = filter;
  if (polygonStatus != null && polygonStatus.length > 0 && !polygonStatus.includes(POLYGON_PENDING_APPROVAL)) {
    return null;
  }

  const approvableValidationStatus =
    validationStatus == null || validationStatus.length === 0
      ? APPROVABLE_VALIDATION_STATUSES
      : APPROVABLE_VALIDATION_STATUSES.filter(status => validationStatus.includes(status));
  if (approvableValidationStatus.length === 0) return null;

  return { ...filter, polygonStatus: [POLYGON_PENDING_APPROVAL], validationStatus: approvableValidationStatus };
};

export const toSelectAllTotals = (
  matchingTotals: PolygonMetricTotals,
  excludedPolygons: SitePolygonLightDto[],
  selectedCount: number
): PolygonMetricTotals => ({
  polygonCount: selectedCount,
  treesPlanted: Math.max(matchingTotals.treesPlanted - sumBy(excludedPolygons, polygon => polygon.numTrees ?? 0), 0),
  restorationAreaHa:
    Math.round(
      Math.max(matchingTotals.restorationAreaHa - sumBy(excludedPolygons, polygon => polygon.calcArea ?? 0), 0) * 100
    ) / 100
});
