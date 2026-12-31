import { appendQueryParams } from "@/utils/appendQueryParams";

export const POLYGON_REVIEW_PATH = "/polygon-review";

export type PolygonReviewQuery = {
  siteUuid?: string;
};

export const getPolygonReviewUrl = (query: PolygonReviewQuery = {}) => appendQueryParams(POLYGON_REVIEW_PATH, query);
