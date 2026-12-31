import { useT } from "@transifex/react";
import { useMemo } from "react";

import type { ValidationCheckCategory, ValidationCheckKey } from "@/constants/validationChecks";

export const useValidationCategoryLabels = () => {
  const t = useT();

  return useMemo(
    (): Record<ValidationCheckCategory, string> => ({
      geometry: t("Geometry"),
      dataCompleteness: t("Data Completeness"),
      goalReconciliation: t("Site and Project Goal Reconciliation"),
      siteReportReconciliation: t("Site Report Reconciliation")
    }),
    [t]
  );
};

export const useValidationCheckLabels = () => {
  const t = useT();

  return useMemo(
    (): Record<ValidationCheckKey, string> => ({
      overlap: t("No overlaps"),
      selfIntersection: t("Self-intersection"),
      coordinateSystem: t("Coordinate system"),
      sizeLimit: t("Size limit"),
      spike: t("Spikes"),
      geometryType: t("Geometry type"),
      withinCountry: t("Within country"),
      requiredAttributes: t("Required attributes"),
      plantStartDate: t("Plant Start Date"),
      totalArea: t("Mapped area vs hectare goal"),
      restorationPractice: t("Restoration practice"),
      landUse: t("Land use"),
      treeDensity: t("Tree density per land type"),
      siteReportTrees: t("Trees in site reports vs approved polygons")
    }),
    [t]
  );
};
