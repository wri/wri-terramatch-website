import { Box, Flex } from "@chakra-ui/react";
import { useT } from "@transifex/react";
import { useCallback, useMemo, useState } from "react";

import OverviewMapArea from "@/components/elements/Map-mapbox/components/OverviewMapArea";
import { downloadProjectSitePolygonsGeoJson } from "@/components/elements/Map-mapbox/utils";
import StatusTag from "@/components/elements/StatusTag/StatusTag";
import AboutPageItem from "@/components/extensive/PageElements/AboutPageItem/AboutPageItem";
import { MapPlaceholder } from "@/components/extensive/PageElements/MapPlaceholder/MapPlaceholder";
import PageContent from "@/components/extensive/PageElements/PageContent/PageContent";
import PageItem from "@/components/extensive/PageElements/PageItem/PageItem";
import { useSitePolygonMapIndex } from "@/connections/SitePolygons";
import { useUserAssociations } from "@/connections/UserAssociation";
import { PENDING_APPROVAL } from "@/constants/statuses";
import { shouldHideNurseries, useFrameworkContext } from "@/context/framework.provider";
import { ProjectFullDto } from "@/generated/v3/entityService/entityServiceSchemas";
import { useGetEditEntityHandler } from "@/hooks/entity/useGetEditEntityHandler";
import { SITE_POLYGON_MAP_INITIAL_HEIGHT } from "@/pages/site/[uuid]/constants/sitePolygonMapSizing";
import type { ButtonGroupButtonProps } from "@/redesignComponents/actions/Buttons/ButtonGroup/ButtonGroup";
import TagSubmission from "@/redesignComponents/actions/Tags/TagSubmission/TagSubmission";
import ProfileListCard from "@/redesignComponents/containers/Cards/ProfileListCard/ProfileListCard";
import { ChevronRightIcon, DownloadIcon, SiteIcon } from "@/redesignComponents/foundations/Icons";
import { useRouter } from "@/router/useRouter";
import Log from "@/utils/log";

import InviteMonitoringPartnerModal from "../components/InviteMonitoringPartnerModal";
import EntitySetUpSection from "./EntitySetUpSection";
import KeyIndicatorsInsightsTab from "./KeyIndicatorsInsights";
import LatestImagesSectionTab from "./LatestImagesSection";

interface ProjectOverviewTabProps {
  project: ProjectFullDto;
  onViewSites?: () => void;
  onViewNurseries?: () => void;
}

const ProjectOverviewTab = ({ project, onViewSites, onViewNurseries }: ProjectOverviewTabProps) => {
  const router = useRouter();
  const t = useT();
  const { framework } = useFrameworkContext();
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [isProjectSetupComplete, setIsProjectSetupComplete] = useState(false);
  const { handleEdit, EditModals } = useGetEditEntityHandler({
    entityName: "projects",
    entityUUID: project.uuid,
    entityStatus: project.status ?? "draft",
    updateRequestStatus: project.updateRequestStatus,
    feedback: project.feedback,
    useInformationRequiredModal: true
  });

  const [, { data: associatedUsers }] = useUserAssociations({
    uuid: project.uuid,
    model: "projects"
  });

  const monitoringPartners = useMemo(() => {
    return associatedUsers
      ?.filter(user => user.roles.includes("project-developer"))
      ?.slice(0, 3)
      .map(user => ({
        id: user.uuid,
        name: user.fullName
        //TODO: replace with actual image once it is implemented
      }));
  }, [associatedUsers]);
  const projectManagers = useMemo(() => {
    return associatedUsers
      ?.filter(user => user.roles.includes("project-manager"))
      .map(user => ({
        id: user.uuid,
        name: user.fullName
        //TODO: replace with actual image once it is implemented
      }));
  }, [associatedUsers]);
  const handleEditClick = useCallback(() => handleEdit(), [handleEdit]);

  const goToTab = useCallback(
    (tab: string) => {
      router.push({ pathname: router.pathname, query: { ...router.query, tab: tab } }, undefined, {
        shallow: true
      });
    },
    [router]
  );

  const handleInviteClick = useCallback(() => {
    setShowInviteModal(true);
  }, []);

  const handleDownloadPolygons = async () => {
    if (!project?.uuid || !project?.name) return;

    setIsDownloading(true);
    try {
      await downloadProjectSitePolygonsGeoJson(project.uuid, project.name);
    } catch (error) {
      Log.error("Failed to download project polygons:", error);
    } finally {
      setIsDownloading(false);
    }
  };

  const hideNurseries = shouldHideNurseries(framework);

  const addSitesAndNurseriesButtons = useMemo<ButtonGroupButtonProps[]>(() => {
    const buttons: ButtonGroupButtonProps[] = [
      {
        id: "add-sites",
        variant: "borderless",
        size: "small",
        rightIcon: <ChevronRightIcon boxSize={4} />,
        className: "!text-theme-neutral-100",
        children: t("Add Sites"),
        onClick: () => onViewSites?.()
      }
    ];

    if (!hideNurseries) {
      buttons.push({
        id: "add-nurseries",
        variant: "borderless",
        size: "small",
        rightIcon: <ChevronRightIcon boxSize={4} />,
        className: "!text-theme-neutral-100",
        children: t("Add Nurseries"),
        onClick: () => onViewNurseries?.()
      });
    }

    return buttons;
  }, [hideNurseries, onViewNurseries, onViewSites, t]);

  const [projectMapIndexLoaded, { data: projectMapIndex }] = useSitePolygonMapIndex({
    entityName: "projects",
    entityUuid: project.uuid,
    enabled: project.uuid != null
  });

  const isDraftOrPendingApproval =
    project.status === "draft" ||
    project.status === PENDING_APPROVAL ||
    project.updateRequestStatus === PENDING_APPROVAL;

  const showSiteAreasMapPlaceholder =
    projectMapIndexLoaded && (projectMapIndex?.total ?? 0) === 0 && isDraftOrPendingApproval;

  const teamMemberItems = useMemo(
    () => [
      {
        title: t("Project Managers"),
        profiles: projectManagers,
        onProfileClick: () => {},
        type: "project-manager"
      },
      {
        title: t("Monitoring Partners"),
        profiles: monitoringPartners,
        onProfileClick: () => {},
        type: "monitoring-partner"
      }
    ],
    [monitoringPartners, projectManagers, t]
  );

  return (
    <PageContent>
      {EditModals}
      <InviteMonitoringPartnerModal
        projectUUID={project.uuid}
        open={showInviteModal}
        onClose={() => setShowInviteModal(false)}
      />
      <Flex gap={7} className="flex-col sm:flex-row sm:items-stretch">
        <PageItem
          title={t("Project Map")}
          flexProps={{ flex: 1 }}
          className="min-h-0"
          buttonProps={{
            variant: "secondary",
            size: "small",
            children: t("View Sites"),
            rightIcon: <ChevronRightIcon />,
            onClick: onViewSites ?? (() => void router.push(`/project/${project.uuid}?tab=sites`))
          }}
          downloadButtonProps={{
            variant: "secondary",
            size: "small",
            children: t("Download Project Polygons"),
            leftIcon: <DownloadIcon />,
            onClick: handleDownloadPolygons,
            loading: isDownloading
          }}
        >
          <Box className="relative flex-1 overflow-hidden rounded" minH={SITE_POLYGON_MAP_INITIAL_HEIGHT}>
            <OverviewMapArea
              entityModel={project}
              type="projects"
              className="h-full min-h-0 rounded"
              hideFullscreenControl={true}
            />
            {showSiteAreasMapPlaceholder && (
              <MapPlaceholder
                icon={<SiteIcon boxSize={6} color="neutral.100" />}
                title={t("Project Sites not defined")}
                className="z-10 bg-map-project-placeholder"
                buttonGroupProps={{ buttons: addSitesAndNurseriesButtons }}
              />
            )}
          </Box>
        </PageItem>
        <PageItem
          flexProps={{ width: "fit-content", overflow: "hidden" }}
          className="!w-full !max-w-full sm:!w-[35%] sm:!max-w-[35%] lg:!w-[30%] lg:!max-w-[30%]"
          title={t("Project Set Up")}
          tag={
            project.updateRequestStatus === PENDING_APPROVAL ? (
              <TagSubmission state="pending-approval" />
            ) : (
              <StatusTag status={project?.status} />
            )
          }
          buttonProps={{
            variant: "primary",
            size: "small",
            children: isProjectSetupComplete ? t("Edit") : t("Continue"),
            rightIcon: <ChevronRightIcon />,
            onClick: handleEditClick
          }}
        >
          <Box backgroundColor="neutral.100" padding={5} borderRadius={1}>
            <EntitySetUpSection onStatusChange={setIsProjectSetupComplete} entity={project} type="projects" />
          </Box>
        </PageItem>
      </Flex>
      <PageItem
        title={t("Key Indicators & Insights")}
        flexProps={{ paddingY: 2, width: "100%" }}
        buttonProps={{
          variant: "secondary",
          size: "small",
          children: t("View Progress & Goals"),
          rightIcon: <ChevronRightIcon />,
          onClick: () => goToTab("goals")
        }}
      >
        <KeyIndicatorsInsightsTab project={project} />
      </PageItem>
      <Flex gap={7} paddingY={2} className="max-h-full flex-col sm:max-h-[39.625rem] sm:flex-row">
        <PageItem
          flexProps={{ flex: 1 }}
          title={t("Team Members")}
          buttonProps={{
            variant: "secondary",
            size: "small",
            children: t("Manage Team"),
            rightIcon: <ChevronRightIcon />,
            onClick: () => goToTab("team-members")
          }}
        >
          <ProfileListCard items={teamMemberItems} onInviteClick={handleInviteClick} />
        </PageItem>
        <PageItem
          title={t("Latest Images")}
          flexProps={{ flex: 1 }}
          buttonProps={{
            variant: "secondary",
            size: "small",
            children: t("View Gallery"),
            rightIcon: <ChevronRightIcon />,
            onClick: () => goToTab("gallery")
          }}
        >
          <LatestImagesSectionTab entityUuid={project.uuid} entityName="projects" />
        </PageItem>
        <AboutPageItem type="project" />
      </Flex>
    </PageContent>
  );
};

export default ProjectOverviewTab;
