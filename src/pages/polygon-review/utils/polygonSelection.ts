import { pick } from "lodash";

import type { SitePolygonSelectionAttributes } from "@/generated/v3/researchService/researchServiceSchemas";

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
  filter: Partial<SitePolygonSelectionAttributes>;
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
