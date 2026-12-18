import { uniq } from "lodash";

import type { ValidationDto } from "@/generated/v3/researchService/researchServiceSchemas";
import {
  getExcludedCriteriaIds,
  getPolygonValidationResult,
  PolygonValidationResult
} from "@/helpers/polygonValidation";

import { getPolygonAnalyticsContext, trackPolygonEvent, trackPolygonIssueEvent } from "./ga4";

export type PolygonType = "monitoring_plot" | "standard";

export type PolygonAnalyticsEntityName = "sites" | "projects";

export type PolygonsAnalyticsEntity = { entityUuid: string; entityType: PolygonAnalyticsEntityName };

/**
 * The entity of an event about some polygons. On a project page it is their site when they all belong to one site,
 * otherwise the project. On a site page it is always the site.
 */
export const getPolygonsAnalyticsEntity = (
  entityName: PolygonAnalyticsEntityName,
  entityUuid: string,
  siteUuids: (string | null | undefined)[]
): PolygonsAnalyticsEntity => {
  const uniqueSiteUuids = uniq(siteUuids);
  return entityName === "projects" && uniqueSiteUuids.length === 1 && uniqueSiteUuids[0] != null
    ? { entityUuid: uniqueSiteUuids[0], entityType: "sites" }
    : { entityUuid, entityType: entityName };
};

export type BulkActionType =
  | "fix_overlap"
  | "run_validation"
  | "submit"
  | "download"
  | "approve"
  | "request_information"
  | "delete";

export type PolygonUploadErrorType = "file_format" | "geometry" | "size_limit" | "duplicate";

export type ProjectSelectionMethod = "list" | "search" | "map";

export type PolygonDownloadScope = "project" | "site";

export type PolygonDownloadFileFormat = "csv" | "geojson" | "kml" | "kmz";

export type PolygonValidationErrorType =
  | "overlap"
  | "self_intersection"
  | "outside_country"
  | "incomplete"
  | "size_limit"
  | "spike"
  | "coordinate_system"
  | "polygon_type"
  | "estimated_area"
  | "plant_start_date"
  | "other";

const CRITERIA_ID_TO_VALIDATION_ERROR: Record<number, PolygonValidationErrorType> = {
  3: "overlap",
  4: "self_intersection",
  5: "coordinate_system",
  6: "size_limit",
  7: "outside_country",
  8: "spike",
  10: "polygon_type",
  12: "estimated_area",
  14: "incomplete",
  15: "plant_start_date"
};

const UPLOAD_ERROR_KEYWORDS: Array<{ pattern: RegExp; errorType: PolygonUploadErrorType }> = [
  { pattern: /size|limit|mb|too large/i, errorType: "size_limit" },
  { pattern: /format|extension|unsupported|kml|geojson|zip|shapefile/i, errorType: "file_format" },
  { pattern: /geometry|invalid|self.?intersect|overlap|coordinate|polygon/i, errorType: "geometry" }
];

export const formatPolygonTargetId = (polygonIds: string[]): string => {
  if (polygonIds.length === 0) {
    return "bulk";
  }
  if (polygonIds.length === 1) {
    return polygonIds[0];
  }
  return "bulk";
};

export const inferUploadFileFormat = (fileName: string): string => {
  const lowerName = fileName.toLowerCase();
  if (lowerName.endsWith(".geojson")) return "geojson";
  if (lowerName.endsWith(".kml")) return "kml";
  if (lowerName.endsWith(".zip")) return "shapefile";
  return "other";
};

export const classifyUploadFailureErrorType = (message: string): PolygonUploadErrorType => {
  for (const { pattern, errorType } of UPLOAD_ERROR_KEYWORDS) {
    if (pattern.test(message)) {
      return errorType;
    }
  }
  return "geometry";
};

export const resolveValidationErrorTypes = (validation: ValidationDto): PolygonValidationErrorType[] => {
  const excludedCriteriaIds = new Set(getExcludedCriteriaIds(validation));
  const errorTypes = new Set<PolygonValidationErrorType>();

  for (const criteria of validation.criteriaList ?? []) {
    if (criteria.valid || excludedCriteriaIds.has(criteria.criteriaId)) {
      continue;
    }

    const mapped = CRITERIA_ID_TO_VALIDATION_ERROR[criteria.criteriaId];
    errorTypes.add(mapped ?? "other");
  }

  return Array.from(errorTypes);
};

export type PreviousValidationResult = "not_validated" | PolygonValidationResult;

const PREVIOUS_VALIDATION_RESULT_BY_STATUS: Record<string, PreviousValidationResult> = {
  passed: "pass",
  partial: "partial",
  failed: "fail"
};

/** The validation state of a polygon before a run. Undefined when it is not known, which is not "not validated". */
export const toPreviousValidationResult = (
  validationStatus: string | null | undefined
): PreviousValidationResult | undefined =>
  validationStatus === null ? "not_validated" : PREVIOUS_VALIDATION_RESULT_BY_STATUS[validationStatus ?? ""];

/** Only a polygon that was not validated before and passes now counts. An unknown previous state does not. */
export const isFirstPassValidation = (
  previousValidationResult: PreviousValidationResult | undefined,
  validationResult: PolygonValidationResult
): boolean => previousValidationResult === "not_validated" && validationResult === "pass";

export const trackPolygonValidationRun = ({
  entityUuid,
  entityType,
  polygonId,
  validationResult,
  previousValidationResult,
  shapeEdited
}: {
  entityUuid: string | null | undefined;
  entityType?: string | null;
  polygonId: string | undefined;
  validationResult: PolygonValidationResult;
  previousValidationResult?: PreviousValidationResult;
  /** Undefined when it is not known whether the shape was edited since its creation. */
  shapeEdited?: boolean;
}): void => {
  const params = {
    ...getPolygonAnalyticsContext({ entityType, entityId: entityUuid }),
    polygon_id: polygonId,
    previous_validation_result: previousValidationResult,
    shape_edited: shapeEdited
  };

  trackPolygonEvent("polygon_validation_run", { ...params, validation_result: validationResult });

  if (isFirstPassValidation(previousValidationResult, validationResult)) {
    trackPolygonEvent("first_pass_validation_passed", { ...params, validation_result: validationResult });
  }
};

export const trackPolygonRunValidationClicked = ({
  entityUuid,
  entityType = "sites",
  polygonIds
}: {
  entityUuid: string;
  entityType?: PolygonAnalyticsEntityName;
  polygonIds: string[];
}): void => {
  trackPolygonEvent("polygon_run_validation_clicked", {
    ...getPolygonAnalyticsContext({ entityType, entityId: entityUuid }),
    polygon_id: formatPolygonTargetId(polygonIds)
  });
};

export const trackPolygonSearchUsed = ({ siteUuid }: { siteUuid: string }): void => {
  trackPolygonEvent("polygon_search_used", {
    ...getPolygonAnalyticsContext({ entityType: "site", entityId: siteUuid })
  });
};

export const trackPolygonFilterApplied = ({
  siteUuid,
  filterTypes
}: {
  siteUuid: string;
  filterTypes: string[];
}): void => {
  if (filterTypes.length === 0) {
    return;
  }

  trackPolygonEvent("polygon_filter_applied", {
    ...getPolygonAnalyticsContext({ entityType: "site", entityId: siteUuid }),
    filter_type: filterTypes.join(",")
  });
};

export const trackPolygonFilterCleared = ({ siteUuid }: { siteUuid: string }): void => {
  trackPolygonEvent("polygon_filter_cleared", {
    ...getPolygonAnalyticsContext({ entityType: "site", entityId: siteUuid })
  });
};

export type PolygonIssueType = "overlap" | "disturbance";

export type PolygonIssueSource = "banner" | "issues_panel";

export const trackPolygonIssueClicked = ({
  issueType,
  issueCount,
  source
}: {
  issueType: PolygonIssueType;
  issueCount: number;
  source: PolygonIssueSource;
}): void => {
  trackPolygonIssueEvent("polygon_issue_clicked", {
    issue_type: issueType,
    issue_count: issueCount,
    source
  });
};

export const trackBulkActionCompleted = ({
  entityUuid,
  entityType = "sites",
  actionType,
  polygonCount
}: {
  entityUuid: string;
  entityType?: PolygonAnalyticsEntityName;
  actionType: BulkActionType;
  polygonCount: number;
}): void => {
  trackPolygonEvent("bulk_action_completed", {
    ...getPolygonAnalyticsContext({ entityType, entityId: entityUuid }),
    action_type: actionType,
    polygon_count: polygonCount
  });
};

export const trackPolygonCommented = ({ siteUuid, polygonId }: { siteUuid: string; polygonId: string }): void => {
  trackPolygonEvent("polygon_commented", {
    ...getPolygonAnalyticsContext({ entityType: "site", entityId: siteUuid }),
    polygon_id: polygonId
  });
};

/** Sent once per confirmed submission, however many polygons it holds. */
export const trackPolygonSubmitted = ({ polygonCount }: { polygonCount: number }): void => {
  trackPolygonEvent("polygon_submitted", { polygon_count: polygonCount });
};

export const trackPolygonDownloaded = ({
  entityUuid,
  entityType = "sites",
  polygonType,
  fileFormat,
  polygonId,
  polygonCount
}: {
  entityUuid: string;
  entityType?: PolygonAnalyticsEntityName;
  polygonType: PolygonType;
  fileFormat: PolygonDownloadFileFormat;
  polygonId?: string;
  polygonCount?: number;
}): void => {
  trackPolygonEvent("polygon_downloaded", {
    ...getPolygonAnalyticsContext({ entityType, entityId: entityUuid }),
    polygon_type: polygonType,
    file_format: fileFormat,
    download_scope: entityType === "projects" ? "project" : "site",
    polygon_id: polygonId,
    polygon_count: polygonCount
  });
};

export const trackPolygonUploadAttempted = ({
  siteUuid,
  fileFormat
}: {
  siteUuid: string;
  fileFormat: string;
}): void => {
  trackPolygonEvent("polygon_upload_attempted", {
    ...getPolygonAnalyticsContext({ entityType: "site", entityId: siteUuid }),
    file_format: fileFormat
  });
};

export const trackPolygonUploadSucceeded = ({
  siteUuid,
  polygonCount,
  isReupload
}: {
  siteUuid: string;
  polygonCount: number;
  isReupload: boolean;
}): void => {
  trackPolygonEvent("polygon_upload_succeeded", {
    ...getPolygonAnalyticsContext({ entityType: "site", entityId: siteUuid }),
    polygon_count: polygonCount
  });

  if (isReupload) {
    trackPolygonEvent("polygon_reuploaded", {
      ...getPolygonAnalyticsContext({ entityType: "site", entityId: siteUuid }),
      polygon_source: "Uploaded"
    });
  }

  trackPolygonEvent("polygon_uploaded", {
    ...getPolygonAnalyticsContext({ entityType: "site", entityId: siteUuid }),
    polygon_id: polygonCount > 1 ? "bulk_upload" : "single_upload",
    polygon_source: "Uploaded",
    polygon_count: polygonCount
  });
};

export const trackPolygonUploadFailed = ({
  siteUuid,
  errorType
}: {
  siteUuid: string;
  errorType: PolygonUploadErrorType;
}): void => {
  trackPolygonEvent("polygon_upload_failed", {
    ...getPolygonAnalyticsContext({ entityType: "site", entityId: siteUuid }),
    error_type: errorType
  });
};

export const trackPolygonUploadError = ({
  siteUuid,
  errorType
}: {
  siteUuid: string;
  errorType: PolygonUploadErrorType;
}): void => {
  trackPolygonEvent("polygon_upload_error", {
    ...getPolygonAnalyticsContext({ entityType: "site", entityId: siteUuid }),
    error_type: errorType
  });
};

export const trackPolygonValidationResults = ({
  entityUuid,
  entityType = "sites",
  polygonId,
  validation,
  priorValidationStatus,
  shapeEdited
}: {
  entityUuid: string;
  entityType?: PolygonAnalyticsEntityName;
  polygonId: string;
  validation: ValidationDto;
  /** The polygon validation status before the run: null when it was not validated, undefined when it is unknown. */
  priorValidationStatus?: string | null;
  shapeEdited?: boolean;
}): void => {
  const validationResult = getPolygonValidationResult(validation);

  trackPolygonValidationRun({
    entityUuid,
    entityType,
    polygonId,
    validationResult,
    previousValidationResult: toPreviousValidationResult(priorValidationStatus),
    shapeEdited
  });

  if (validationResult !== "fail") return;

  for (const errorType of resolveValidationErrorTypes(validation)) {
    trackPolygonEvent("polygon_validation_error", {
      ...getPolygonAnalyticsContext({ entityType, entityId: entityUuid }),
      polygon_id: polygonId,
      error_type: errorType
    });
  }
};

export const trackPolygonStatusChanged = ({
  entityUuid,
  entityType = "sites",
  polygonId,
  fromStatus,
  toStatus
}: {
  entityUuid: string;
  entityType?: PolygonAnalyticsEntityName;
  polygonId: string;
  fromStatus: string;
  toStatus: string;
}): void => {
  trackPolygonEvent("polygon_status_changed", {
    ...getPolygonAnalyticsContext({ entityType, entityId: entityUuid }),
    polygon_id: polygonId,
    from_status: fromStatus,
    to_status: toStatus
  });

  if (toStatus === "information-required") {
    trackPolygonEvent("polygon_information_required", {
      ...getPolygonAnalyticsContext({ entityType, entityId: entityUuid }),
      polygon_id: polygonId
    });
  }
};

export const resolveActivePolygonFilterTypes = ({
  polygonStatus,
  validationStatus,
  plantStartFrom,
  plantStartTo,
  practice,
  targetSys,
  submissionCycle,
  hasOverlap,
  hasDisturbance,
  showDeleted
}: {
  polygonStatus: string[];
  validationStatus: string[];
  plantStartFrom: string;
  plantStartTo: string;
  practice: string[];
  targetSys: string[];
  submissionCycle: string[];
  hasOverlap: boolean;
  hasDisturbance: boolean;
  showDeleted: boolean;
}): string[] => {
  if (showDeleted) return ["deleted"];

  const filterTypes: string[] = [];
  if (polygonStatus.length > 0) filterTypes.push("status");
  if (validationStatus.length > 0) filterTypes.push("validation_result");
  if (plantStartFrom !== "" || plantStartTo !== "") filterTypes.push("plant_start_date");
  if (practice.length > 0) filterTypes.push("practice");
  if (targetSys.length > 0) filterTypes.push("target_land_use");
  if (submissionCycle.length > 0) filterTypes.push("submission_cycle");
  if (hasOverlap) filterTypes.push("overlap");
  if (hasDisturbance) filterTypes.push("disturbance");
  return filterTypes;
};

export const trackPolygonProjectSelected = ({
  projectUuid,
  selectionMethod,
  frameworkFacetUsed,
  countryFacetUsed
}: {
  projectUuid: string;
  selectionMethod: ProjectSelectionMethod;
  frameworkFacetUsed: boolean;
  countryFacetUsed: boolean;
}): void => {
  trackPolygonEvent("polygon_project_selected", {
    entity_type: "project",
    entity_id: projectUuid,
    selection_method: selectionMethod,
    framework_facet_used: frameworkFacetUsed,
    country_facet_used: countryFacetUsed
  });
};

export const trackPolygonDeleted = ({
  siteUuid,
  polygonIds,
  polygonCount
}: {
  siteUuid?: string;
  polygonIds: string[];
  polygonCount: number;
}): void => {
  trackPolygonEvent("polygon_deleted", {
    ...(siteUuid != null ? getPolygonAnalyticsContext({ entityType: "site", entityId: siteUuid }) : {}),
    polygon_id: formatPolygonTargetId(polygonIds),
    polygon_count: polygonCount
  });
};

export const trackPolygonApprovalWarningResolved = ({
  polygonId,
  outcome
}: {
  polygonId: string;
  outcome: "proceeded" | "cancelled";
}): void => {
  trackPolygonEvent("polygon_approval_warning_resolved", {
    polygon_id: polygonId,
    warning_type: "area_over_125",
    outcome
  });
};
