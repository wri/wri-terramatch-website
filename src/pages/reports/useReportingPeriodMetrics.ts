import { useT } from "@transifex/react";
import { useMemo } from "react";

import {
  getReportKeyIndicatorFramework,
  ReportKeyIndicatorFramework
} from "@/components/reports/KeyIndicators/reportKeyIndicatorPrimitives";
import { useLightNurseryReportList, useLightSiteReportList } from "@/connections/Entity";
import { NurseryReportLightDto, SiteReportLightDto } from "@/generated/v3/entityService/entityServiceSchemas";
import { isNotNull } from "@/utils/array";

import { ReportsIndexReport } from "./reportIndex.types";
import { useReportsSelectionState } from "./ReportsSelection.provider";

type PeriodMetricTotals = {
  treesGrowing: number;
  treesRegenerated: number;
  seedlingsGrown: number;
};

export type ReportingPeriodMetricCard = {
  key: "trees-growing" | "trees-regenerated" | "jobs" | "seedlings-grown";
  metricName: string;
  title: string;
  tooltip: string;
  progress: number;
  filtered?: number;
  selection?: number;
  color: string;
};

const treesRegeneratingFromSite = (report: SiteReportLightDto) => {
  const speciesTotal = report.totalTreesRegeneratingSpeciesCount ?? 0;
  return speciesTotal > 0 ? speciesTotal : report.numTreesRegenerating ?? 0;
};

const treesGrowingFromSite = (report: SiteReportLightDto) =>
  (report.totalTreesPlantedCount ?? 0) + (report.totalSeedsPlantedCount ?? 0) + treesRegeneratingFromSite(report);

const totalsFromLoadedReports = (
  reports: ReportsIndexReport[],
  siteReports: Array<SiteReportLightDto | undefined> | undefined,
  nurseryReports: Array<NurseryReportLightDto | undefined> | undefined
): PeriodMetricTotals => {
  const sitesById = new Map((siteReports ?? []).filter(isNotNull).map(report => [report.uuid, report] as const));
  const nurseriesById = new Map((nurseryReports ?? []).filter(isNotNull).map(report => [report.uuid, report] as const));

  return reports.reduce<PeriodMetricTotals>(
    (totals, report) => {
      if (report.type === "site-report") {
        const siteReport = sitesById.get(report.id);
        if (siteReport == null || siteReport.nothingToReport === true) return totals;
        return {
          ...totals,
          treesGrowing: totals.treesGrowing + treesGrowingFromSite(siteReport),
          treesRegenerated: totals.treesRegenerated + treesRegeneratingFromSite(siteReport)
        };
      }
      if (report.type === "nursery-report") {
        const nurseryReport = nurseriesById.get(report.id);
        if (nurseryReport == null || nurseryReport.nothingToReport === true) return totals;
        return {
          ...totals,
          seedlingsGrown: totals.seedlingsGrown + (nurseryReport.seedlingsYoungTrees ?? 0)
        };
      }
      return totals;
    },
    { treesGrowing: 0, treesRegenerated: 0, seedlingsGrown: 0 }
  );
};

const idsOfType = (reports: ReportsIndexReport[], type: ReportsIndexReport["type"]) =>
  reports.filter(report => report.type === type).map(report => report.id);

const getPeriodMetricName = (key: ReportingPeriodMetricCard["key"], framework: ReportKeyIndicatorFramework): string => {
  if (key === "trees-growing") return framework === "hbf" ? "saplings_growing" : "trees_growing";
  if (key === "jobs") return framework === "terrafund" ? "jobs_created" : "workdays_created";
  if (key === "seedlings-grown") return "seedlings_grown";
  return "trees_regenerated";
};

const includesProjectReport = (reports: ReportsIndexReport[]) =>
  reports.some(report => report.type === "project-report");

type MetricLayerTotals = {
  treesGrowing?: number;
  treesRegenerated?: number;
  seedlingsGrown?: number;
  jobs?: number;
};

const layerTotalsFromReports = (
  subset: ReportsIndexReport[],
  siteReports: Array<SiteReportLightDto | undefined> | undefined,
  nurseryReports: Array<NurseryReportLightDto | undefined> | undefined,
  jobsTotal: number | null | undefined
): MetricLayerTotals => {
  const totals = totalsFromLoadedReports(subset, siteReports, nurseryReports);
  const hasSiteReport = subset.some(report => report.type === "site-report");
  const hasNurseryReport = subset.some(report => report.type === "nursery-report");
  return {
    treesGrowing: hasSiteReport ? totals.treesGrowing : undefined,
    treesRegenerated: hasSiteReport ? totals.treesRegenerated : undefined,
    seedlingsGrown: hasNurseryReport ? totals.seedlingsGrown : undefined,
    jobs: includesProjectReport(subset) ? jobsTotal ?? 0 : undefined
  };
};

type UseReportingPeriodMetricsArgs = {
  reports: ReportsIndexReport[];
  allReports: ReportsIndexReport[];
  hasReportSubset: boolean;
  jobsTotal: number | null | undefined;
};

export const useReportingPeriodMetrics = ({
  reports,
  allReports,
  hasReportSubset,
  jobsTotal
}: UseReportingPeriodMetricsArgs) => {
  const { selectedReports } = useReportsSelectionState();
  const periodSelectedReports = useMemo(() => {
    const visibleKeys = new Set(reports.map(report => `${report.type}:${report.id}`));
    return selectedReports.filter(
      (report): report is ReportsIndexReport =>
        (report.type === "project-report" || report.type === "site-report" || report.type === "nursery-report") &&
        visibleKeys.has(`${report.type}:${report.id}`)
    );
  }, [reports, selectedReports]);
  const hasSelection = periodSelectedReports.length > 0;

  const siteIds = useMemo(() => idsOfType(allReports, "site-report"), [allReports]);
  const nurseryIds = useMemo(() => idsOfType(allReports, "nursery-report"), [allReports]);

  const [, { data: siteReports }] = useLightSiteReportList({ ids: siteIds });
  const [, { data: nurseryReports }] = useLightNurseryReportList({ ids: nurseryIds });

  const periodTotals = useMemo(
    () => totalsFromLoadedReports(allReports, siteReports, nurseryReports),
    [allReports, nurseryReports, siteReports]
  );

  const showFiltered = useMemo(() => {
    if (hasReportSubset) return true;
    if (reports.length !== allReports.length) return true;
    const visibleKeys = new Set(reports.map(report => `${report.type}:${report.id}`));
    return allReports.some(report => !visibleKeys.has(`${report.type}:${report.id}`));
  }, [allReports, hasReportSubset, reports]);

  const filteredTotals = useMemo(() => {
    if (!showFiltered) return null;
    // A filter can leave out every report a metric comes from (e.g. only due or draft reports), which still shows
    // as "Filtered: 0".
    const {
      treesGrowing = 0,
      treesRegenerated = 0,
      seedlingsGrown = 0,
      jobs = 0
    } = layerTotalsFromReports(reports, siteReports, nurseryReports, jobsTotal);
    return { treesGrowing, treesRegenerated, seedlingsGrown, jobs };
  }, [jobsTotal, nurseryReports, reports, showFiltered, siteReports]);

  const selectionTotals = useMemo(() => {
    if (!hasSelection) return null;
    return layerTotalsFromReports(periodSelectedReports, siteReports, nurseryReports, jobsTotal);
  }, [hasSelection, jobsTotal, nurseryReports, periodSelectedReports, siteReports]);

  const jobsProgress = jobsTotal ?? 0;

  return {
    periodTotals,
    filteredTotals,
    selectionTotals,
    jobsProgress
  };
};

export const useReportingPeriodMetricCards = (
  frameworkKey: string | null,
  periodTotals: PeriodMetricTotals,
  jobsProgress: number,
  filteredTotals: MetricLayerTotals | null,
  selectionTotals: MetricLayerTotals | null
): ReportingPeriodMetricCard[] => {
  const t = useT();
  const framework: ReportKeyIndicatorFramework = getReportKeyIndicatorFramework(frameworkKey);

  return useMemo(() => {
    const layers = (
      progress: number,
      filtered: number | undefined,
      selection: number | undefined
    ): Pick<ReportingPeriodMetricCard, "progress" | "filtered" | "selection"> => ({ progress, filtered, selection });

    if (framework === "ppc") {
      return [
        {
          key: "trees-growing",
          metricName: getPeriodMetricName("trees-growing", framework),
          title: t("Trees Growing"),
          tooltip: t(
            "Planted + direct seeded + regenerating this period, aggregated from site reports in this reporting period."
          ),
          ...layers(periodTotals.treesGrowing, filteredTotals?.treesGrowing, selectionTotals?.treesGrowing),
          color: "secondary.600"
        },
        {
          key: "jobs",
          metricName: getPeriodMetricName("jobs", framework),
          title: t("Workdays Created"),
          tooltip: t("This is the total number of workdays created in this reporting period."),
          ...layers(jobsProgress, filteredTotals?.jobs, selectionTotals?.jobs),
          color: "primary.600"
        }
      ];
    }

    if (framework === "hbf") {
      return [
        {
          key: "trees-growing",
          metricName: getPeriodMetricName("trees-growing", framework),
          title: t("Saplings Growing"),
          tooltip: t("Planted + direct seeded + regenerating, reported in this reporting period."),
          ...layers(periodTotals.treesGrowing, filteredTotals?.treesGrowing, selectionTotals?.treesGrowing),
          color: "secondary.600"
        },
        {
          key: "jobs",
          metricName: getPeriodMetricName("jobs", framework),
          title: t("Workdays Created"),
          tooltip: t("This is the number of direct workdays reported in this reporting period."),
          ...layers(jobsProgress, filteredTotals?.jobs, selectionTotals?.jobs),
          color: "primary.600"
        }
      ];
    }

    return [
      {
        key: "trees-growing",
        metricName: getPeriodMetricName("trees-growing", framework),
        title: t("Trees Growing"),
        tooltip: t(
          "Trees planted + direct seeded + naturally regenerating, summed across site reports in this reporting period."
        ),
        ...layers(periodTotals.treesGrowing, filteredTotals?.treesGrowing, selectionTotals?.treesGrowing),
        color: "secondary.600"
      },
      {
        key: "trees-regenerated",
        metricName: getPeriodMetricName("trees-regenerated", framework),
        title: t("Trees Regenerated"),
        tooltip: t("This is the total number of trees naturally regenerating in this reporting period."),
        ...layers(periodTotals.treesRegenerated, filteredTotals?.treesRegenerated, selectionTotals?.treesRegenerated),
        color: "secondary.600"
      },
      {
        key: "jobs",
        metricName: getPeriodMetricName("jobs", framework),
        title: t("Jobs Created"),
        tooltip: t("This is the number of jobs created in this reporting period."),
        ...layers(jobsProgress, filteredTotals?.jobs, selectionTotals?.jobs),
        color: "primary.600"
      },
      {
        key: "seedlings-grown",
        metricName: getPeriodMetricName("seedlings-grown", framework),
        title: t("Seedlings Grown"),
        tooltip: t("This is the sum of seedlings grown across different nurseries in this reporting period."),
        ...layers(periodTotals.seedlingsGrown, filteredTotals?.seedlingsGrown, selectionTotals?.seedlingsGrown),
        color: "secondary.600"
      }
    ];
  }, [filteredTotals, framework, jobsProgress, periodTotals, selectionTotals, t]);
};
