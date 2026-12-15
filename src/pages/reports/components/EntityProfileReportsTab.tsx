import { Flex, Text } from "@chakra-ui/react";
import { useT } from "@transifex/react";
import { FC, useMemo } from "react";
import { twMerge } from "tailwind-merge";

import PageContent from "@/components/extensive/PageElements/PageContent/PageContent";
import { useLightProject } from "@/connections/Entity";
import { ReportsProvider, useReportsContext, useReportsTabFilters } from "@/context/reports.provider";
import { ProjectLightDto } from "@/generated/v3/entityService/entityServiceSchemas";
import { getReportPeriodOptions, getSectionReportingPeriods } from "@/pages/reports/reportPeriodFilter";
import ReportProfileOriginProvider from "@/pages/reports/ReportProfileOrigin.provider";
import ReportsSelectionProvider from "@/pages/reports/ReportsSelection.provider";
import { ReportingPeriodMetricCard } from "@/pages/reports/useReportingPeriodMetrics";
import { useReportsIndexData } from "@/pages/reports/useReportsIndexData";
import { useReportsIndexFilters } from "@/pages/reports/useReportsIndexFilters";
import NoResults from "@/redesignComponents/content/NoResults/NoResults";
import { LoadingIcon } from "@/redesignComponents/foundations/Icons";

import ReportingPeriodSection from "./ReportingPeriodSection";
import ReportsIndexBulkBar from "./ReportsIndexBulkBar";
import ReportsIndexHeader from "./ReportsIndexHeader";

const PROFILE_METRIC_KEYS: Record<"site" | "nursery", ReportingPeriodMetricCard["key"][]> = {
  site: ["trees-growing", "trees-regenerated", "jobs"],
  nursery: ["seedlings-grown"]
};

interface EntityProfileReportsTabProps {
  source: "site" | "nursery";
  entityUuid: string;
  projectUuid: string | null;
  origin?: string;
}

interface EntityProfileReportsContentProps extends Omit<EntityProfileReportsTabProps, "projectUuid"> {
  project: ProjectLightDto;
}

const EntityProfileReportsContent: FC<EntityProfileReportsContentProps> = ({ source, entityUuid, project }) => {
  const t = useT();
  const { searchTerm, setSearchTerm } = useReportsContext();
  // This page has no tabs: its filters are kept under "progress-reports", the tab its header is given.
  const { filters } = useReportsTabFilters("progress-reports");
  const { sections, loading, error } = useReportsIndexData(project, source, entityUuid);
  const { filteredProgressSections, progressReportCount, progressNeedsAction } = useReportsIndexFilters({
    progressSections: sections,
    additionalSections: [],
    query: searchTerm,
    filters
  });

  const hasActivePeriodFilter =
    filters.dueDateFrom !== "" || filters.dueDateTo !== "" || filters.dueMonth !== "" || filters.dueYear !== "";
  const hasReportSubset = filters.statuses.length > 0 || filters.updateStatuses.length > 0 || hasActivePeriodFilter;

  // A site / nursery's reports all belong to one project, so the project level accordion is skipped
  // and the reporting periods are listed directly.
  const periods = useMemo(
    () => filteredProgressSections.flatMap(section => section.periods),
    [filteredProgressSections]
  );
  const periodOptions = useMemo(() => getReportPeriodOptions(getSectionReportingPeriods(sections), []), [sections]);
  const unfilteredReportsByPeriodId = useMemo(
    () => new Map(sections.flatMap(section => section.periods).map(period => [period.id, period.reports])),
    [sections]
  );

  return (
    <div className="flex h-full w-full flex-col">
      <ReportsIndexHeader
        activeTab="progress-reports"
        source={source}
        sourceUuid={entityUuid}
        projectUuid={project.uuid}
        projectFrameworkKey={project.frameworkKey}
        reportCount={progressReportCount}
        loading={loading}
        needsAction={progressNeedsAction}
        viewValue={source}
        viewItems={[]}
        periodOptions={periodOptions}
        onTabChange={() => {}}
        onViewChange={() => {}}
        onQueryChange={setSearchTerm}
        indexHref=""
        entityProfile
        showSearchInput
      />
      <PageContent className={twMerge("h-auto flex-1 bg-theme-neutral-100 px-2 pt-0 pb-8")}>
        {loading ? (
          <Flex minHeight="15rem" alignItems="center" justifyContent="center" gap={3}>
            <LoadingIcon boxSize={6} className="animate-spin" color="primary.700" />
            <Text textStyle="400" color="neutral.800">
              {t("Loading reports...")}
            </Text>
          </Flex>
        ) : error ? (
          <NoResults
            title={t("Reports could not be loaded")}
            description={t("Please refresh the page and try again.")}
          />
        ) : periods.length === 0 ? (
          <NoResults title={t("No reports found")} description={t("Try changing your filters.")} />
        ) : (
          <div className="space-y-0.5 bg-theme-neutral-200 pt-0.5">
            {periods.map((period, index) => (
              <ReportingPeriodSection
                key={period.id}
                period={period}
                allPeriodReports={unfilteredReportsByPeriodId.get(period.id)}
                defaultOpen={index === 0}
                hasReportSubset={hasReportSubset}
                indexHref=""
                metricKeys={PROFILE_METRIC_KEYS[source]}
              />
            ))}
          </div>
        )}

        <ReportsIndexBulkBar />
      </PageContent>
    </div>
  );
};

/**
 * The Reports tab on a site or nursery profile: the progress reports of that one entity, grouped by
 * reporting period.
 */
const EntityProfileReportsTab: FC<EntityProfileReportsTabProps> = ({ source, entityUuid, projectUuid, origin }) => {
  const [, { data: project }] = useLightProject({ id: projectUuid ?? undefined });

  return project == null ? null : (
    <ReportsProvider>
      <ReportsSelectionProvider key={`${source}:${entityUuid}`}>
        <ReportProfileOriginProvider source={source} uuid={entityUuid} origin={origin}>
          <EntityProfileReportsContent source={source} entityUuid={entityUuid} project={project} origin={origin} />
        </ReportProfileOriginProvider>
      </ReportsSelectionProvider>
    </ReportsProvider>
  );
};

export default EntityProfileReportsTab;
