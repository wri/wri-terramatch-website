import { useT } from "@transifex/react";
import { useMemo } from "react";

import { ActionDto } from "@/generated/v3/userService/userServiceSchemas";
import { getEntityCombinedStatus, getEntityDetailPageLink } from "@/helpers/entity";
import { useDate } from "@/hooks/useDate";
import {
  ALL_NEEDS_ACTION_REPORTS_URL,
  ALL_REPORTS_URL,
  getProjectNeedsActionReportsUrl
} from "@/pages/reports/reportIndex.utils";
import { getReportingPeriod } from "@/pages/reports/reportPeriodFilter";
import Link from "@/router/Link";
import { sortByDate } from "@/utils/sort";

import { IconNames } from "../../Icon/Icon";
import ActionTrackerCard from "../ActionTrackerCard";
import { ActionTrackerCardRowProps } from "../ActionTrackerCardRow";
import {
  type ReportActionTarget,
  filterDisplayableReportActions,
  getProjectName,
  getProjectUuid,
  getTaskUuid,
  groupSiteAndNurseryReportsByTask
} from "./ReportsCard.utils";

export type ReportsCardProps = {
  actions?: ActionDto[];
};

const ReportsCard = ({ actions }: ReportsCardProps) => {
  const t = useT();

  const { format } = useDate();

  const reportActions = useMemo(() => {
    if (!actions) return [];
    const displayableActions = filterDisplayableReportActions(actions);
    const projectReportActions = displayableActions.filter((a: ActionDto) => a.targetableType === "projectReports");
    const siteAndNurseryByTask = groupSiteAndNurseryReportsByTask(displayableActions);

    type CardWithSort = { card: ActionTrackerCardRowProps; sortAt: string };
    const cardsWithSort: CardWithSort[] = [];

    projectReportActions.forEach((action: ActionDto) => {
      const target = action.target as ReportActionTarget;
      const status = getEntityCombinedStatus(target);
      const projectUuid = getProjectUuid(target);

      const dueText = target?.dueAt != null ? t("<strong>Due:</strong> {date}", { date: format(target.dueAt) }) : "";

      const ctaLink =
        projectUuid != null
          ? getProjectNeedsActionReportsUrl(projectUuid, getReportingPeriod(target.dueAt))
          : getEntityDetailPageLink("project-reports", target?.uuid ?? "");

      cardsWithSort.push({
        sortAt: target?.updatedAt ?? "",
        card: {
          status: status ?? "draft",
          ctaLink,
          ctaText: t("View Report(s)"),
          title: getProjectName(target) ?? "",
          subtitle: dueText.trim()
        } as ActionTrackerCardRowProps
      });
    });

    siteAndNurseryByTask.forEach(
      (
        { siteReports, nurseryReports }: { siteReports: ActionDto[]; nurseryReports: ActionDto[] },
        taskUuid: string
      ) => {
        const hasProjectReportForTask = projectReportActions.some((a: ActionDto) => {
          const tgt = a.target as ReportActionTarget;
          return getTaskUuid(tgt) === taskUuid;
        });

        if (hasProjectReportForTask) return;

        const allReports: ActionDto[] = [...siteReports, ...nurseryReports];
        const representative = allReports[0];

        if (representative == null) return;

        const target = representative.target as ReportActionTarget;
        const projectUuid = getProjectUuid(target);

        if (projectUuid == null) return;

        const statuses = allReports.map(report => getEntityCombinedStatus(report.target as ReportActionTarget));

        const status = statuses.some(s => s?.includes("information-required") || s?.includes("information-required"))
          ? "information-required"
          : statuses.some(s => s?.includes("due"))
          ? "due"
          : "draft";

        const maxUpdatedAt = allReports.reduce<string>((max, report) => {
          const updatedAt = (report.target as ReportActionTarget)?.updatedAt ?? "";
          return updatedAt > max ? updatedAt : max;
        }, "");

        const dueDates = allReports
          .map(report => (report.target as ReportActionTarget)?.dueAt)
          .filter((d): d is string => d != null);

        const earliestDue =
          dueDates.length > 0 ? [...dueDates].sort((a, b) => new Date(a).getTime() - new Date(b).getTime())[0] : null;

        const dueText = earliestDue != null ? t("<strong>Due:</strong> {date}", { date: format(earliestDue) }) : "";

        const ctaLink = getProjectNeedsActionReportsUrl(projectUuid, getReportingPeriod(earliestDue));

        cardsWithSort.push({
          sortAt: maxUpdatedAt,
          card: {
            status,
            ctaLink,
            ctaText: t("View Report(s)"),
            title: getProjectName(target) ?? "",
            subtitle: dueText.trim()
          } as ActionTrackerCardRowProps
        });
      }
    );

    return sortByDate([...cardsWithSort], "sortAt")
      .map(({ card }: CardWithSort) => card)
      .slice(0, 5);
  }, [actions, format, t]);

  return (
    <ActionTrackerCard
      data={reportActions}
      title={t("Reports")}
      subtitle={reportActions.length && t("You have {n} report(s) to complete", { n: reportActions.length })}
      icon={IconNames.ARROW_SPIN_CIRCLE}
      limit={5}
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
