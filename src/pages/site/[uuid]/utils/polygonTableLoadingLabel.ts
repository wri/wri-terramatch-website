import { getFixingOverlapsProgressLabel, getValidatingProgressLabel } from "./polygonOperationToasts";

type GetPolygonTableLoadingLabelParams = {
  t: (key: string, params?: Record<string, unknown>) => string;
  isFixingOverlaps: boolean;
  fixingOverlapsCount: number;
  isValidatingPolygons: boolean;
  validatingPolygonCount: number;
};

export const getPolygonTableLoadingLabel = ({
  t,
  isFixingOverlaps,
  fixingOverlapsCount,
  isValidatingPolygons,
  validatingPolygonCount
}: GetPolygonTableLoadingLabelParams) => {
  if (isFixingOverlaps) {
    return getFixingOverlapsProgressLabel(t, fixingOverlapsCount);
  }

  if (isValidatingPolygons) {
    return getValidatingProgressLabel(t, validatingPolygonCount);
  }

  return t("Loading polygons");
};
