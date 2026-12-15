import { Flex, Text } from "@chakra-ui/react";
import { useT } from "@transifex/react";
import { uniq } from "lodash";
import { FC, useMemo } from "react";
import { twMerge } from "tailwind-merge";

import PageContent from "@/components/extensive/PageElements/PageContent/PageContent";
import { ReportsProvider, useReportsContext, useReportsTabFilters } from "@/context/reports.provider";
import { ProjectFullDto } from "@/generated/v3/entityService/entityServiceSchemas";
import AdditionalReportsContent from "@/pages/reports/components/AdditionalReportsContent";
import ProjectReportsSection from "@/pages/reports/components/ProjectReportsSection";
import {
  getDefaultProgressFiltersForSource,
  ReportTypeOption
} from "@/pages/reports/components/reportFilter.constants";
import ReportsIndexBulkBar from "@/pages/reports/components/ReportsIndexBulkBar";
import ReportsIndexHeader from "@/pages/reports/components/ReportsIndexHeader";
import { AdditionalReportsEntitySection, ReportsIndexProjectSection } from "@/pages/reports/reportIndex.types";
import {
  combineNeedsActionSummaries,
  getReportsAccordionResetKey,
  getTreeSpeciesUploadPeriods
} from "@/pages/reports/reportIndex.utils";
import { getReportPeriodOptions, getSectionReportingPeriods } from "@/pages/reports/reportPeriodFilter";
import ReportProfileOriginProvider from "@/pages/reports/ReportProfileOrigin.provider";
import ReportsSelectionProvider from "@/pages/reports/ReportsSelection.provider";
import { useAdditionalReportsData } from "@/pages/reports/useAdditionalReportsData";
import { useReportsIndexData } from "@/pages/reports/useReportsIndexData";
import { useReportsIndexFilters } from "@/pages/reports/useReportsIndexFilters";
import NoResults from "@/redesignComponents/content/NoResults/NoResults";
import { LoadingIcon } from "@/redesignComponents/foundations/Icons";

const getAdditionalSectionReportTypes = (sections: AdditionalReportsEntitySection[]): ReportTypeOption[] =>
  sections.flatMap(section => [
    ...section.groups.filter(group => group.reports.length > 0).map(group => group.type),
    ...getAdditionalSectionReportTypes(section.children ?? [])
  ]);

const getAvailableReportTypes = (
  progressSections: ReportsIndexProjectSection[],
  additionalSections: AdditionalReportsEntitySection[]
): ReportTypeOption[] =>
  uniq([
    ...progressSections.flatMap(section =>
      section.periods.flatMap(period => period.reports.map(report => report.type))
    ),
    ...getAdditionalSectionReportTypes(additionalSections)
  ]);

interface ReportsTabProps {
  project: ProjectFullDto;
}

const ReportsTabContent: FC<ReportsTabProps> = ({ project }) => {
  const t = useT();
  const { searchTerm, setSearchTerm } = useReportsContext();
  // This page has no tabs: its filters are kept under "progress-reports", the tab its header is given.
  const { filters } = useReportsTabFilters("progress-reports");
  const {
    sections: progressSections,
    loading: progressLoading,
    error: progressError
  } = useReportsIndexData(project, "project", project.uuid);
  const {
    sections: additionalSections,
    loading: additionalLoading,
    error: additionalError
  } = useAdditionalReportsData(project, true, project.organisationUuid, "project");
  const {
    filteredProgressSections,
    filteredAdditionalSections,
    progressReportCount,
    additionalReportCount,
    progressNeedsAction,
    additionalNeedsAction
  } = useReportsIndexFilters({
    progressSections,
    additionalSections,
    query: searchTerm,
    filters,
    reportTypesSpanSections: true
  });
  const projectNeedsAction = useMemo(
    () => combineNeedsActionSummaries(progressNeedsAction, additionalNeedsAction),
    [progressNeedsAction, additionalNeedsAction]
  );

  const loading = progressLoading || additionalLoading;
  const error = progressError || additionalError;
  const hasResults = filteredProgressSections.length > 0 || filteredAdditionalSections.length > 0;
  const hasActiveSearch = searchTerm.trim().length > 0;
  const hasActivePeriodFilter =
    filters.dueDateFrom !== "" || filters.dueDateTo !== "" || filters.dueMonth !== "" || filters.dueYear !== "";
  const defaultReportTypes = getDefaultProgressFiltersForSource("project").reportTypes;
  const hasUserReportTypeFilter =
    filters.reportTypes.length !== defaultReportTypes.length ||
    defaultReportTypes.some(type => !filters.reportTypes.includes(type));
  const hasReportSubset =
    hasActiveSearch ||
    hasUserReportTypeFilter ||
    filters.statuses.length > 0 ||
    filters.updateStatuses.length > 0 ||
    hasActivePeriodFilter;

  const periodOptions = useMemo(
    () => getReportPeriodOptions(getSectionReportingPeriods(progressSections), additionalSections),
    [additionalSections, progressSections]
  );
  const availableReportTypes = useMemo(
    () => getAvailableReportTypes(progressSections, additionalSections),
    [additionalSections, progressSections]
  );
  // Built from every progress report of the project, so the filters in use don't change what can be uploaded to.
  const treeSpeciesUploadPeriods = useMemo(() => {
    if (progressLoading) return undefined;
    const section = progressSections.find(({ id }) => id === project.uuid);
    return section == null ? [] : getTreeSpeciesUploadPeriods(section);
  }, [progressLoading, progressSections, project.uuid]);
  const accordionOpenResetKey = getReportsAccordionResetKey(searchTerm, filters);
  const unfilteredPeriodsByProjectId = useMemo(
    () => new Map(progressSections.map(section => [section.id, section.periods])),
    [progressSections]
  );

  return (
    <div className="flex h-full w-full flex-col">
      <ReportsIndexHeader
        activeTab="progress-reports"
        source="project"
        sourceUuid={project.uuid}
        projectUuid={project.uuid}
        projectFrameworkKey={project.frameworkKey}
        reportCount={progressReportCount + additionalReportCount}
        loading={loading}
        needsAction={projectNeedsAction}
        viewValue="project"
        viewItems={[]}
        periodOptions={periodOptions}
        onTabChange={() => {}}
        onViewChange={() => {}}
        onQueryChange={setSearchTerm}
        indexHref=""
        entityProfile
        availableReportTypes={availableReportTypes}
        treeSpeciesUploadPeriods={treeSpeciesUploadPeriods}
      />
      <PageContent className={twMerge("bg-theme-neutral-100 h-auto flex-1 px-2 pt-0 pb-8")}>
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
        ) : !hasResults ? (
          <NoResults
            title={t("No reports found")}
            description={
              hasActiveSearch
                ? t("We couldn’t find any reports matching your search. Try a different keyword.")
                : t("Try changing your search or filters.")
            }
          />
        ) : (
          <div className="space-y-4">
            {filteredProgressSections.map((section, index) => (
              <ProjectReportsSection
                key={section.id}
                section={section}
                sectionName={t("Progress Reports")}
                unfilteredPeriods={unfilteredPeriodsByProjectId.get(section.id)}
                defaultOpen={index === 0}
                openResetKey={accordionOpenResetKey}
                hasReportSubset={hasReportSubset}
                indexHref=""
              />
            ))}
            {filteredAdditionalSections.length > 0 && (
              <AdditionalReportsContent
                sections={filteredAdditionalSections}
                sectionName={t("Additional Reports")}
                loading={false}
                error={false}
                openResetKey={accordionOpenResetKey}
                openFirstSection={filteredProgressSections.length === 0}
                indexHref=""
              />
            )}
          </div>
        )}

        <ReportsIndexBulkBar />
      </PageContent>
    </div>
  );
};

const ReportsTab: FC<ReportsTabProps> = ({ project }) => (
  <ReportsProvider>
    <ReportsSelectionProvider key={`project:${project.uuid}`}>
      <ReportProfileOriginProvider source="project" uuid={project.uuid}>
        <ReportsTabContent project={project} />
      </ReportProfileOriginProvider>
    </ReportsSelectionProvider>
  </ReportsProvider>
);

export default ReportsTab;
