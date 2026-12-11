import { POLYGON_APPROVED, POLYGON_PENDING_APPROVAL } from "@/constants/polygonStatuses";
import { SitePolygonLightDto } from "@/generated/v3/researchService/researchServiceSchemas";

export const ANR_MONITORING_PLOTS_REQUIRED_PRACTICE = "assisted-natural-regeneration";

const ANR_MONITORING_PLOTS_ELIGIBLE_STATUSES: readonly SitePolygonLightDto["status"][] = [
  POLYGON_APPROVED,
  POLYGON_PENDING_APPROVAL
];

export type SitePolygonAnrEligibilityInput = Pick<SitePolygonLightDto, "status" | "practice">;

export function isSitePolygonEligibleForAnrMonitoringPlots(
  sitePolygon: SitePolygonAnrEligibilityInput | null | undefined
): boolean {
  if (sitePolygon == null) {
    return false;
  }
  if (!ANR_MONITORING_PLOTS_ELIGIBLE_STATUSES.includes(sitePolygon.status)) {
    return false;
  }
  return (sitePolygon.practice ?? []).includes(ANR_MONITORING_PLOTS_REQUIRED_PRACTICE);
}
