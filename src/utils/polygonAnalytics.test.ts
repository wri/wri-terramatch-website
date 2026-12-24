import type { ValidationDto } from "@/generated/v3/researchService/researchServiceSchemas";

import {
  classifyUploadFailureErrorType,
  formatPolygonTargetId,
  inferUploadFileFormat,
  isFirstPassValidation,
  resolveActivePolygonFilterTypes,
  resolveValidationErrorTypes,
  toPreviousValidationResult
} from "./polygonAnalytics";

describe("polygonAnalytics", () => {
  describe("formatPolygonTargetId", () => {
    it("returns bulk for empty and multi selections", () => {
      expect(formatPolygonTargetId([])).toBe("bulk");
      expect(formatPolygonTargetId(["a", "b"])).toBe("bulk");
    });

    it("returns the polygon id for a single selection", () => {
      expect(formatPolygonTargetId(["polygon-1"])).toBe("polygon-1");
    });
  });

  describe("inferUploadFileFormat", () => {
    it("maps supported upload extensions", () => {
      expect(inferUploadFileFormat("site.geojson")).toBe("geojson");
      expect(inferUploadFileFormat("site.kml")).toBe("kml");
      expect(inferUploadFileFormat("site.zip")).toBe("shapefile");
    });
  });

  describe("classifyUploadFailureErrorType", () => {
    it("classifies common upload failures", () => {
      expect(classifyUploadFailureErrorType("Unsupported file format")).toBe("file_format");
      expect(classifyUploadFailureErrorType("File exceeds size limit")).toBe("size_limit");
      expect(classifyUploadFailureErrorType("Invalid geometry")).toBe("geometry");
    });
  });

  describe("resolveValidationErrorTypes", () => {
    it("maps failed criteria ids to error types", () => {
      const validation: ValidationDto = {
        polygonUuid: "polygon-1",
        criteriaList: [
          {
            criteriaId: 3,
            validationType: "OVERLAPPING",
            valid: false,
            createdAt: "2025-11-28T20:41:50.060Z"
          },
          {
            criteriaId: 14,
            validationType: "DATA_COMPLETENESS",
            valid: false,
            createdAt: "2025-11-28T20:41:50.060Z"
          }
        ]
      };

      expect(resolveValidationErrorTypes(validation)).toEqual(["overlap", "incomplete"]);
    });
  });

  describe("toPreviousValidationResult", () => {
    it("maps the polygon validation status to the four previous results", () => {
      expect(toPreviousValidationResult(null)).toBe("not_validated");
      expect(toPreviousValidationResult("passed")).toBe("pass");
      expect(toPreviousValidationResult("partial")).toBe("partial");
      expect(toPreviousValidationResult("failed")).toBe("fail");
    });

    it("leaves an unknown status undefined", () => {
      expect(toPreviousValidationResult(undefined)).toBeUndefined();
    });
  });

  describe("isFirstPassValidation", () => {
    it("counts only a pass of a polygon that was not validated", () => {
      expect(isFirstPassValidation("not_validated", "pass")).toBe(true);
      expect(isFirstPassValidation("not_validated", "partial")).toBe(false);
      expect(isFirstPassValidation("not_validated", "fail")).toBe(false);
      expect(isFirstPassValidation("pass", "pass")).toBe(false);
      expect(isFirstPassValidation("partial", "pass")).toBe(false);
      expect(isFirstPassValidation("fail", "pass")).toBe(false);
    });

    it("does not count an unknown previous state", () => {
      expect(isFirstPassValidation(undefined, "pass")).toBe(false);
    });
  });

  describe("resolveActivePolygonFilterTypes", () => {
    it("returns canonical filter type names", () => {
      expect(
        resolveActivePolygonFilterTypes({
          polygonStatus: ["draft"],
          validationStatus: ["failed"],
          plantStartFrom: "",
          plantStartTo: "",
          practice: [],
          targetSys: [],
          submissionCycle: [],
          hasOverlap: true,
          hasDisturbance: false,
          showDeleted: false
        })
      ).toEqual(["status", "validation_result", "overlap"]);
    });

    it("includes disturbance when hasDisturbance is active", () => {
      expect(
        resolveActivePolygonFilterTypes({
          polygonStatus: [],
          validationStatus: [],
          plantStartFrom: "",
          plantStartTo: "",
          practice: [],
          targetSys: [],
          submissionCycle: [],
          hasOverlap: false,
          hasDisturbance: true,
          showDeleted: false
        })
      ).toEqual(["disturbance"]);
    });
  });
});
