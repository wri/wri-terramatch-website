import { useEffect, useRef } from "react";

import { EntityFullDto } from "@/connections/Entity";
import { EntityName } from "@/types/common";
import { PAGE_CONTEXT_REPORT_EDIT } from "@/utils/analytics/pageContext";
import {
  isReportReopened,
  resolveReportEntityTypeFromEntityName,
  trackReportAnalyticsEvent
} from "@/utils/analytics/reportAnalytics";
import { getAnalyticsUserRole } from "@/utils/analytics/userRole";
import { FormAnalyticsEntity } from "@/utils/ga4";

type EditEntity = FormAnalyticsEntity & Pick<EntityFullDto, "uuid" | "status" | "createdAt" | "updatedAt">;

export const useReportEditOpened = (
  entityName: EntityName,
  entityId: string,
  entity: EditEntity | null | undefined
) => {
  const trackedEntityId = useRef<string | null>(null);

  useEffect(() => {
    if (entity == null || entity.uuid !== entityId || trackedEntityId.current === entityId) return;

    const entityType = resolveReportEntityTypeFromEntityName(entityName);
    if (entityType == null) return;

    trackedEntityId.current = entityId;
    const context = {
      entity,
      entityType,
      entityId,
      userRole: getAnalyticsUserRole(),
      page_context: PAGE_CONTEXT_REPORT_EDIT
    };

    trackReportAnalyticsEvent("report_opened", context);
    if (isReportReopened(entity)) {
      trackReportAnalyticsEvent("report_reopened", context);
    }
  }, [entity, entityId, entityName]);
};
