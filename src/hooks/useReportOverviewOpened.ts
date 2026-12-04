import { useEffect, useRef } from "react";

import { ReportEntityType } from "@/utils/analytics/reportAnalytics";
import { trackReportOverviewReportOpened } from "@/utils/analytics/reportsIndexAnalytics";

/** Sends `report_opened` once per report shown on its overview page. Switching tabs is not a new open. */
export const useReportOverviewOpened = (entityType: ReportEntityType, entityId: string) => {
  const trackedEntityId = useRef<string | null>(null);

  useEffect(() => {
    if (trackedEntityId.current === entityId) return;

    trackedEntityId.current = entityId;
    trackReportOverviewReportOpened({ entityType, entityId });
  }, [entityId, entityType]);
};
