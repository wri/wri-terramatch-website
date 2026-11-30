import { FC, PropsWithChildren, useEffect, useMemo } from "react";

import { MetricsCardAnalyticsContext } from "@/components/reports/HighLevelMetrics/HighLevelMetricsCard";
import { getReportKeyIndicatorFramework } from "@/components/reports/KeyIndicators/reportKeyIndicatorPrimitives";
import { EntityIndexMetricScope } from "@/utils/analytics/entityIndexAnalytics";

import { useEntityIndexAnalytics } from "./EntityIndexAnalytics.provider";

type EntityIndexMetricsAnalyticsProps = {
  projectUuid: string;
  frameworkKey: string | null;
  metricScope: EntityIndexMetricScope;
};

/** Reports a project's metric cards as viewed, and their tooltip clicks, on the index pages that track them. */
const EntityIndexMetricsAnalytics: FC<PropsWithChildren<EntityIndexMetricsAnalyticsProps>> = ({
  projectUuid,
  frameworkKey,
  metricScope,
  children
}) => {
  const analytics = useEntityIndexAnalytics();
  const framework = getReportKeyIndicatorFramework(frameworkKey);

  useEffect(() => {
    analytics?.trackMetricsCardsViewed({ projectUuid, framework, metricScope });
  }, [analytics, framework, metricScope, projectUuid]);

  const metricsCardAnalytics = useMemo(
    () =>
      analytics == null
        ? null
        : {
            onTooltipEngaged: (metricName: string) =>
              analytics.trackMetricsCardTooltipEngaged({ projectUuid, framework, metricScope, metricName })
          },
    [analytics, framework, metricScope, projectUuid]
  );

  return (
    <MetricsCardAnalyticsContext.Provider value={metricsCardAnalytics}>{children}</MetricsCardAnalyticsContext.Provider>
  );
};

export default EntityIndexMetricsAnalytics;
