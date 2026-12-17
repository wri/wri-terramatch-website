import { useT } from "@transifex/react";
import { FC, ReactElement, useEffect, useMemo } from "react";

import EntityGalleryTab from "@/components/extensive/EntityGallery/EntityGalleryTab";
import LoadingContainer from "@/components/generic/Loading/LoadingContainer";
import { useFullProject, useFullProjectReport } from "@/connections/Entity";
import { useTask } from "@/connections/Task";
import FrameworkProvider, { shouldHideNurseries, useFrameworkContext } from "@/context/framework.provider";
import { ProjectReportFullDto, TaskFullDto } from "@/generated/v3/entityService/entityServiceSchemas";
import { useReportBreadcrumbs } from "@/hooks/useReportBreadcrumbs";
import { useReportOverviewOpened } from "@/hooks/useReportOverviewOpened";
import { useValueChanged } from "@/hooks/useValueChanged";
import { getProjectReportsTabUrl, withReportOrigin } from "@/pages/reports/reportIndex.utils";
import { getReportingPeriod } from "@/pages/reports/reportPeriodFilter";
import Button from "@/redesignComponents/actions/Buttons/Button/Button";
import ReportBanner from "@/redesignComponents/content/Banner/ReportBanner/ReportBanner";
import { showToast } from "@/redesignComponents/status/Toast/showToast";
import { useRouter } from "@/router/useRouter";
import ResponsiveTypography from "@/styles/ResponsiveTypography";
import { PAGE_CONTEXT_REPORT_OVERVIEW } from "@/utils/analytics/pageContext";
import Log from "@/utils/log";

import AuditLog from "./tabs/AuditLog";
import ProjectReportDetailsTab from "./tabs/Details";
import GoalsAndProgressTab from "./tabs/GoalsAndProgress";
import NurseryReportsTab from "./tabs/NurseryReports";
import Overview from "./tabs/Overview";
import SiteReportsTab from "./tabs/SiteReports";

type TabItem = {
  key: string;
  title: string;
  renderBody: () => ReactElement;
};

type ProjectReportContentProps = {
  projectReport: ProjectReportFullDto;
  task?: TaskFullDto;
};

const ProjectReportContent: FC<ProjectReportContentProps> = ({ projectReport, task }) => {
  const t = useT();
  useReportOverviewOpened("project-report", projectReport);
  const router = useRouter();
  const { framework } = useFrameworkContext();
  const [, { data: project }] = useFullProject({ id: projectReport.projectUuid! });
  const hideNurseries = shouldHideNurseries(framework);
  const reportTitle = projectReport.reportTitle ?? t("Project Report");
  const currentTab = (router.query.tab as string) ?? "overview";
  const breadcrumbs = useReportBreadcrumbs(
    { label: reportTitle, link: `/reports/project-report/${projectReport.uuid}` },
    "project",
    { project: { uuid: projectReport.projectUuid, name: projectReport.projectName } }
  );

  const reportingPeriod = getReportingPeriod(task?.dueAt ?? projectReport.dueAt);
  const getLinkedReportsUrl = (reportType: "site-report" | "nursery-report") =>
    projectReport.projectUuid == null
      ? undefined
      : getProjectReportsTabUrl(projectReport.projectUuid, reportType, reportingPeriod);
  const siteReportsUrl = getLinkedReportsUrl("site-report");
  const nurseryReportsUrl = getLinkedReportsUrl("nursery-report");

  const isRedirectingToReportsIndex = currentTab === "site-reports" || currentTab === "nursery-reports";

  useEffect(() => {
    const url =
      currentTab === "site-reports" ? siteReportsUrl : currentTab === "nursery-reports" ? nurseryReportsUrl : undefined;
    if (url != null) void router.replace(url);
  }, [currentTab, nurseryReportsUrl, router, siteReportsUrl]);

  const tabItems = useMemo<TabItem[]>(
    () => [
      {
        key: "overview",
        title: t("Overview"),
        renderBody: () => <Overview projectReport={projectReport} project={project} />
      },
      {
        key: "details",
        title: t("Report Details"),
        renderBody: () => <ProjectReportDetailsTab report={projectReport} />
      },
      {
        key: "gallery",
        title: t("Gallery"),
        renderBody: () => (
          <EntityGalleryTab
            modelName="projectReports"
            modelUUID={projectReport.uuid}
            modelTitle={t("Report")}
            entityData={project}
            emptyStateContent={t(
              "Your gallery is currently empty. Add images by using the 'Edit' button on this report."
            )}
            sharedDriveLink={projectReport.sharedDriveLink!}
          />
        )
      },
      {
        key: "goals",
        title: t("Indicators & Insights"),
        renderBody: () => <GoalsAndProgressTab projectReport={projectReport} project={project} />
      },
      {
        key: "site-reports",
        title: t("Site Reports"),
        renderBody: () => <SiteReportsTab taskUuid={projectReport.taskUuid!} />
      },
      {
        key: "nursery-reports",
        title: t("Nursery Reports"),
        renderBody: () => <NurseryReportsTab taskUuid={projectReport.taskUuid!} />
      },
      {
        key: "audit-log",
        title: t("Audit Log"),
        renderBody: () => <AuditLog projectReport={projectReport} />
      }
    ],
    [projectReport, project, t]
  );

  const tabBarTabs = useMemo(
    () =>
      tabItems
        .filter(item => !["site-reports", "nursery-reports"].includes(item.key))
        .map(item => ({ value: item.key, label: item.title })),
    [tabItems]
  );

  const activeTabItem = tabItems.find(item => item.key === currentTab) ?? tabItems[0];

  return (
    <>
      <ResponsiveTypography />
      <title>{reportTitle}</title>
      <ReportBanner
        pageContext={PAGE_CONTEXT_REPORT_OVERVIEW}
        report={projectReport}
        title={reportTitle}
        dueAt={task?.dueAt ?? projectReport.dueAt}
        entityName="project-report"
        breadcrumbs={breadcrumbs}
        suffix={
          <div className="flex gap-1.5">
            <div className="flex gap-1.5">
              <Button
                variant="borderless"
                size="small"
                className="underline underline-offset-2"
                onClick={() => router.push(`/project/${projectReport.projectUuid}`)}
              >
                {t("Project Profile")}
              </Button>
              <span className="text-sm text-theme-neutral-300">|</span>
              <Button
                variant="borderless"
                size="small"
                className="underline underline-offset-2"
                onClick={() => {
                  if (siteReportsUrl != null) void router.push(siteReportsUrl);
                }}
              >
                {t("Site Reports")}
              </Button>
              {!hideNurseries && (
                <>
                  <span className="text-sm text-theme-neutral-300">|</span>
                  <Button
                    variant="borderless"
                    size="small"
                    className="underline underline-offset-2"
                    onClick={() => {
                      if (nurseryReportsUrl != null) void router.push(nurseryReportsUrl);
                    }}
                  >
                    {t("Nursery Reports")}
                  </Button>
                </>
              )}
            </div>
          </div>
        }
        toolbar={{
          tabBar: {
            tabs: tabBarTabs,
            defaultValue: currentTab,
            onTabClick: (tabValue: string) => {
              router.push(
                withReportOrigin(`/reports/project-report/${projectReport.uuid}?tab=${tabValue}`, router.query),
                undefined,
                { shallow: true }
              );
            }
          }
        }}
      />
      <div className="flex flex-1">{isRedirectingToReportsIndex ? null : activeTabItem.renderBody()}</div>
    </>
  );
};

const ProjectReportDetailPage = () => {
  const uuid = useRouter().query.uuid as string;
  const t = useT();
  const [isLoaded, { data: projectReport, loadFailure }] = useFullProjectReport({ id: uuid });
  useValueChanged(isLoaded, () => {
    if (isLoaded && projectReport == null) {
      Log.error("Project report not found", { uuid, loadFailure });
      showToast({
        label: t("Project report not found"),
        type: "error",
        placement: "bottom",
        duration: 5000
      });
    }
  });

  const [, { data: task }] = useTask({ id: projectReport?.taskUuid! });

  return (
    <FrameworkProvider frameworkKey={projectReport?.frameworkKey}>
      <LoadingContainer loading={!isLoaded}>
        {projectReport == null ? null : <ProjectReportContent projectReport={projectReport} task={task} />}
      </LoadingContainer>
    </FrameworkProvider>
  );
};

export default ProjectReportDetailPage;
