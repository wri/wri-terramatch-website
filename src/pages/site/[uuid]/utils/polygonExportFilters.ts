import { pick } from "lodash";

import type { GeoJsonExportAttributes } from "@/generated/v3/researchService/researchServiceSchemas";

const EXPORT_FILTER_KEYS = [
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
  "deletedOnly",
  "search",
  "searchFields"
] as const satisfies readonly (keyof GeoJsonExportAttributes)[];

export type PolygonExportFilter = Pick<GeoJsonExportAttributes, (typeof EXPORT_FILTER_KEYS)[number]>;

export const toPolygonExportFilter = (filter: Partial<GeoJsonExportAttributes>): PolygonExportFilter =>
  pick(filter, EXPORT_FILTER_KEYS);
