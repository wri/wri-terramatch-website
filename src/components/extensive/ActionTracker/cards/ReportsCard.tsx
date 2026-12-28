import { useT } from "@transifex/react";
import { FC, useMemo } from "react";

import { TaskLightDto } from "@/generated/v3/entityService/entityServiceSchemas";
import { useDate } from "@/hooks/useDate";
import {
  ALL_NEEDS_ACTION_REPORTS_URL,
  ALL_REPORTS_URL,
  getProjectNeedsActionReportsUrl
} from "@/pages/reports/reportIndex.utils";
import { getReportingPeriod, toDueDate } from "@/pages/reports/reportPeriodFilter";
import Link from "@/router/Link";

import { IconNames } from "../../Icon/Icon";
import ActionTrackerCard from "../ActionTrackerCard";
import { ActionTrackerCardRowProps } from "../ActionTrackerCardRow";
import ReportTaskDetails from "./ReportTaskDetails";

export type ReportsCardProps = {
  /** The reporting tasks that need action, in the order they're shown. */
  tasks?: TaskLightDto[];
  /** How many reporting tasks need action, including the ones that aren't shown. */
  total?: number;
};

const ReportsCard: FC<ReportsCardProps> = ({ tasks, total = 0 }) => {
  const t = useT();
  const { format } = useDate();

  const rows = useMemo(
    () =>
      (tasks ?? []).map(({ projectUuid, projectName, dueAt, needsActionCount }): ActionTrackerCardRowProps => {
        const dueDate = toDueDate(dueAt);
        return {
          title: projectName,
          subtitle:
            dueDate == null
              ? ""
              : t("<strong>Reporting Period:</strong> {period}", { period: format(dueDate, "MMMM yyyy") }),
          details: <ReportTaskDetails dueAt={dueAt} needsActionCount={needsActionCount} />,
          ctaText: t("View Report(s)"),
          ctaLink: getProjectNeedsActionReportsUrl(projectUuid, getReportingPeriod(dueAt))
        };
      }),
    [format, t, tasks]
  );

  return (
    <ActionTrackerCard
      data={rows}
      title={t("Reports")}
      subtitle={total > 0 ? t("You have {n} outstanding task(s)", { n: total }) : undefined}
      icon={IconNames.ARROW_SPIN_CIRCLE}
      emptyState={{
        title: t("Track your reporting tasks"),
        subtitle: t(
          "You will find the updates to your reporting tasks here. To view your reports, click the button below."
        ),
        buttonProps: {
          as: Link,
          href: ALL_REPORTS_URL,
          children: t("View my reports")
        }
      }}
      cta={{ as: Link, href: ALL_NEEDS_ACTION_REPORTS_URL, children: t("View all reports") }}
    />
  );
};

export default ReportsCard;
