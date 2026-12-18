import { Box, Flex, Text } from "@chakra-ui/react";
import { useT } from "@transifex/react";
import { FC, ReactNode, useCallback, useEffect, useMemo, useRef } from "react";

import useCollectionsTotal from "@/components/extensive/TrackingCollapseGrid/hooks";
import HighLevelMetricsCard from "@/components/reports/HighLevelMetrics/HighLevelMetricsCard";
import {
  DemographicsLoader,
  getReportKeyIndicatorFramework,
  getTooltipContent
} from "@/components/reports/KeyIndicators/reportKeyIndicatorPrimitives";
import { useLightProjectReport } from "@/connections/Entity";
import FrameworkProvider from "@/context/framework.provider";
import { DemographicCollections } from "@/generated/v3/entityService/entityServiceConstants";
import { useDate } from "@/hooks/useDate";
import { useIndexAccordionOpen } from "@/hooks/useIndexAccordionOpen";
import { useIsAdmin } from "@/hooks/useIsAdmin";
import { useIsMobile } from "@/hooks/useIsMobile";
import { useReportsIndexAnalytics } from "@/hooks/useReportsIndexAnalytics";
import Accordion from "@/redesignComponents/containers/Accordion/Accordion";
import ListSectionHeader from "@/redesignComponents/containers/Accordion/ListSectionHeader";
import IndexMetricCardRow from "@/redesignComponents/dataDisplay/Metrics/IndexMetricCardRow";
import { DueIcon, JobsIcon, RegenerationIcon, SeedlingsIcon, TreeIcon } from "@/redesignComponents/foundations/Icons";
import { PAGE_CONTEXT_REPORTS_INDEX } from "@/utils/analytics/pageContext";

import { ReportsIndexPeriod, ReportsIndexReport } from "../reportIndex.types";
import {
  getReportingPeriodAnalyticsStatus,
  getReportingPeriodDueDateType,
  getReportsRequiringAttention
} from "../reportIndex.utils";
import { getIsoMonth, getIsoYear, toDueDate } from "../reportPeriodFilter";
import {
  ReportingPeriodMetricCard,
  useReportingPeriodMetricCards,
  useReportingPeriodMetrics
} from "../useReportingPeriodMetrics";
import ReportAttentionStatusLabels from "./ReportAttentionStatusLabels";
import ReportsIndexTable from "./ReportsIndexTable";

type ReportingPeriodSectionProps = {
  period: ReportsIndexPeriod;
  allPeriodReports?: ReportsIndexReport[];
  defaultOpen?: boolean;
  openResetKey?: string;
  storageKey?: string;
  restoreOpen?: boolean;
  expandForPeriodFilter?: boolean;
  metricsReady?: boolean;
  hasReportSubset?: boolean;
  indexHref?: string;
  restoreReportId?: string;
  onRowRestored?: () => void;
  metricKeys?: ReportingPeriodMetricCard["key"][];
};

type ReportingPeriodMetricsRowProps = {
  open: boolean;
  reports: ReportsIndexReport[];
  allReports: ReportsIndexReport[];
  hasReportSubset: boolean;
  projectReportUuid: string | null;
  frameworkKey: string | null;
  metricKeys?: ReportingPeriodMetricCard["key"][];
};

const usePeriodJobsTotal = (projectReportUuid: string | null, frameworkKey: string | null) => {
  const framework = getReportKeyIndicatorFramework(frameworkKey);
  const trackingType = framework === "terrafund" ? "jobs" : "workdays";
  const collections =
    framework === "hbf"
      ? (["direct"] as const)
      : framework === "ppc"
      ? DemographicCollections.WORKDAYS_PROJECT
      : DemographicCollections.JOBS_PROJECT;

  return useCollectionsTotal({
    entity: "projectReports",
    uuid: projectReportUuid ?? "",
    domain: "demographics",
    trackingType,
    collections
  });
};

const metricIcon = (key: string, color: string): ReactNode => {
  if (key === "jobs") return <JobsIcon color={color} boxSize="0.875rem" />;
  if (key === "seedlings-grown") return <SeedlingsIcon color={color} boxSize="0.875rem" />;
  if (key === "trees-regenerated") return <RegenerationIcon color={color} boxSize="0.875rem" />;
  return <TreeIcon color={color} boxSize="0.875rem" />;
};

const ReportingPeriodMetricsRow: FC<ReportingPeriodMetricsRowProps> = ({
  open,
  reports,
  allReports,
  hasReportSubset,
  projectReportUuid,
  frameworkKey,
  metricKeys
}) => {
  const showJobs = metricKeys == null || metricKeys.includes("jobs");
  const jobsTotal = usePeriodJobsTotal(open && showJobs ? projectReportUuid : null, frameworkKey);
  const { periodTotals, filteredTotals, selectionTotals, jobsProgress } = useReportingPeriodMetrics({
    reports,
    allReports,
    hasReportSubset,
    jobsTotal
  });
  const frameworkCards = useReportingPeriodMetricCards(
    frameworkKey,
    periodTotals,
    jobsProgress,
    filteredTotals,
    selectionTotals
  );
  const cards = useMemo(
    () => (metricKeys == null ? frameworkCards : frameworkCards.filter(card => metricKeys.includes(card.key))),
    [frameworkCards, metricKeys]
  );
  const jobsLoading = showJobs && projectReportUuid != null && jobsTotal == null;
  const framework = getReportKeyIndicatorFramework(frameworkKey);
  const metricScope = selectionTotals != null ? "selection" : "period";

  if (jobsLoading) {
    return <DemographicsLoader className="mb-5 h-10 w-full" />;
  }

  const cardsRow = (
    <IndexMetricCardRow
      cards={cards.map(card => ({
        key: card.key,
        title: card.title,
        color: card.color,
        progress: card.progress,
        goal: 0,
        icon: metricIcon(card.key, card.color),
        tooltipContent: getTooltipContent({ title: card.title, tooltip: card.tooltip }),
        selection: card.selection,
        filtered: card.filtered,
        metricLabel: card.metricName
      }))}
    />
  );

  if (projectReportUuid == null) {
    return cardsRow;
  }

  return (
    <HighLevelMetricsCard
      entityType="project-report"
      entityId={projectReportUuid}
      pageContext={PAGE_CONTEXT_REPORTS_INDEX}
      framework={framework}
      metricScope={metricScope}
    >
      {cardsRow}
    </HighLevelMetricsCard>
  );
};

const ReportingPeriodSection: FC<ReportingPeriodSectionProps> = ({
  period,
  allPeriodReports,
  defaultOpen = false,
  openResetKey,
  storageKey,
  restoreOpen,
  expandForPeriodFilter = false,
  metricsReady = true,
  hasReportSubset = false,
  indexHref,
  restoreReportId,
  onRowRestored,
  metricKeys
}) => {
  const t = useT();
  const { format } = useDate();
  const isAdmin = useIsAdmin();
  const isMobile = useIsMobile();
  const [open, setOpen] = useIndexAccordionOpen({ defaultOpen, resetKey: openResetKey, restoreOpen, storageKey });
  const { trackAttentionDisplayed, trackAccordionExpanded } = useReportsIndexAnalytics();

  useEffect(() => {
    if (expandForPeriodFilter) {
      setOpen(true);
    }
  }, [expandForPeriodFilter, setOpen]);

  const handleOpenChange = useCallback(
    (nextOpen: boolean) => {
      setOpen(nextOpen);
      if (nextOpen && period.projectReportUuid != null) {
        trackAccordionExpanded({ entityType: "project-report", entityId: period.projectReportUuid });
      }
    },
    [period.projectReportUuid, setOpen, trackAccordionExpanded]
  );

  const attentionCount = useMemo(() => getReportsRequiringAttention(period.reports), [period.reports]);
  const periodStatus = getReportingPeriodAnalyticsStatus(period.dueAt, period.reports, isAdmin);

  // Filtering or searching changes the count, but the user was already shown this period's attention count.
  const attentionDisplayedTrackedRef = useRef(false);
  useEffect(() => {
    if (attentionCount === 0 || attentionDisplayedTrackedRef.current) return;
    attentionDisplayedTrackedRef.current = true;
    trackAttentionDisplayed({ attentionCount, periodStatus });
  }, [attentionCount, periodStatus, trackAttentionDisplayed]);

  const dueYear = getIsoYear(period.dueAt);
  const dueMonth = getIsoMonth(period.dueAt);
  const periodLabel =
    dueYear == null || dueMonth == null ? "" : format(new Date(Number(dueYear), Number(dueMonth) - 1, 1), "MMMM yyyy");
  const projectReportUuid = metricsReady ? period.projectReportUuid : null;

  const [reportLoaded, { data: projectReport }] = useLightProjectReport({
    id: open && !isMobile && projectReportUuid != null ? projectReportUuid : undefined
  });
  const frameworkKey = projectReport?.frameworkKey ?? period.frameworkKey;
  const metricsLoading = open && (!metricsReady || (projectReportUuid != null && !reportLoaded));
  const dueDateType = getReportingPeriodDueDateType(period.dueAt, period.reports, isAdmin);
  const dueDate = toDueDate(period.dueAt);
  const formattedDueDate = dueDate == null ? undefined : format(dueDate);
  const dueDateLabel =
    formattedDueDate == null
      ? undefined
      : dueDateType === "info-white"
      ? formattedDueDate
      : t("{date}", { date: formattedDueDate });

  return (
    <Box bg="neutral.100">
      <Accordion
        variant="quaternary"
        open={open}
        onOpenChange={handleOpenChange}
        className="bg-theme-neutral-100"
        classNameHeader="!mb-0"
        isScrollable={false}
        header={
          <ListSectionHeader
            level="sub-level"
            label={t("Reporting Period")}
            title={periodLabel}
            dueIcon={
              <Flex alignItems="center">
                <DueIcon color={dueDateType === "error" ? "error.500" : undefined} />
                {dueDateType === "error" && (
                  <Text textStyle="200">
                    {t("Overdue:")}
                    {"\u00A0"}
                  </Text>
                )}
              </Flex>
            }
            dueDate={dueDateLabel}
            dueDateType={dueDateType}
            statusLabels={<ReportAttentionStatusLabels reports={period.reports} />}
          />
        }
      >
        {open ? (
          <div className="bg-theme-neutral-100 p-4" data-table-scroll-anchor>
            {isMobile ? null : metricsLoading ? (
              <DemographicsLoader className="mb-5 h-10 w-full" />
            ) : (
              <FrameworkProvider frameworkKey={frameworkKey}>
                <ReportingPeriodMetricsRow
                  open={open}
                  reports={period.reports}
                  allReports={allPeriodReports ?? period.reports}
                  hasReportSubset={hasReportSubset}
                  projectReportUuid={projectReportUuid}
                  frameworkKey={frameworkKey}
                  metricKeys={metricKeys}
                />
              </FrameworkProvider>
            )}
            <ReportsIndexTable
              reports={period.reports}
              indexHref={indexHref}
              restoreRowId={restoreReportId}
              onRowRestored={onRowRestored}
            />
          </div>
        ) : null}
      </Accordion>
    </Box>
  );
};

export default ReportingPeriodSection;
