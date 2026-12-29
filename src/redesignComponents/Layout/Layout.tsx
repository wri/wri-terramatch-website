import { Box, Flex } from "@chakra-ui/react";
import { useT } from "@transifex/react";
import classNames from "classnames";
import { FC, Fragment, PropsWithChildren, useEffect } from "react";

import { useFinancialReportIndex } from "@/connections/Entity";
import { useMyOrg } from "@/connections/Organisation";
import { useReportingFrameworks } from "@/connections/ReportingFramework";
import { useMyUser } from "@/connections/User";
import { useIsAdmin } from "@/hooks/useIsAdmin";
import { useUserTasks } from "@/hooks/useUserTasks";
import { useRouter } from "@/router/useRouter";
import LayoutChromeScale from "@/styles/LayoutChromeScale";
import { toSideNavState, trackSideNavDisplayedOnce } from "@/utils/analytics/sideNavigationAnalytics";
import { getSidebarCollapsed, setSidebarCollapsed } from "@/utils/sidebarCollapsedState";
import { getFrameworkNavSections, isOrgPendingApproval } from "@/utils/userAccessUtils";

import { NurseryIcon } from "../foundations/Icons/NavigationSections/NurseryIcon";
import { OpportunitiesIcon } from "../foundations/Icons/NavigationSections/OpportunitiesIcon";
import { OrganizationIcon } from "../foundations/Icons/NavigationSections/OrganizationIcon";
import { PolygonsIcon } from "../foundations/Icons/NavigationSections/PolygonsIcon";
import { ProjectIcon } from "../foundations/Icons/NavigationSections/ProjectIcon";
import { ReportsIcon } from "../foundations/Icons/NavigationSections/ReportsIcon";
import { SiteIcon } from "../foundations/Icons/NavigationSections/SiteIcon";
import { TasksIcon } from "../foundations/Icons/NavigationSections/TasksIcon";
import Footer from "../navigation/Footer/Footer";
import Navbar from "../navigation/NavBar/Navbar";
import SideNavigation, {
  SideNavigationGroup,
  SideNavigationLink
} from "../navigation/NavBar/SideNavigation/SideNavigation";
import { useSideNavUserRole } from "../navigation/NavBar/SideNavigation/useSideNavUserRole";
import { useNavbarData } from "../navigation/NavBar/useNavbarData";
import { useLayoutShell } from "./LayoutShell.provider";

const FOOTER_CLASS_NAME = "mt-auto shrink-0 [zoom:var(--layout-chrome-zoom,1)]";

const SIDE_NAVIGATION_MEDIA_QUERY = "(min-width: 48em)";

const ROUTES_WITHOUT_SIDE_NAVIGATION = [
  "/organization/assign",
  "/organization/create",
  "/organization/status/pending",
  "/organization/status/rejected",
  "/auth/signup/confirm"
];

// Users of an organisation pending approval may only reach their organisation and the opportunities page.
const PENDING_APPROVAL_NAV_ITEMS: SideNavigationLink["navItem"][] = ["organization", "opportunities"];

const LayoutContent: FC<PropsWithChildren> = ({ children }) => {
  const t = useT();
  const router = useRouter();
  // Breadcrumbs of a site / nursery profile start at Projects unless the profile was opened from its own list,
  // so the side menu must highlight the same first level.
  const profileOpenedFromProject = router.pathname === "/site/[uuid]" && router.query.origin !== "sites";
  const nurseryOpenedFromProject = router.pathname === "/nursery/[uuid]" && router.query.origin !== "nurseries";
  const { isSidebarCollapseDisabled, pageResetKey } = useLayoutShell();
  const [, myOrg] = useMyOrg();
  const [, { user: myUser }] = useMyUser();
  const data = useNavbarData();
  const isAdmin = useIsAdmin();
  const userRole = useSideNavUserRole();
  const { pendingCount: pendingTaskCount } = useUserTasks();
  const [reportingFrameworksLoaded, { data: reportingFrameworks }] = useReportingFrameworks({
    enabled: data.isLoggedIn && !isAdmin
  });
  const frameworkSections = getFrameworkNavSections(myUser?.frameworks, reportingFrameworks);
  const showSites = isAdmin || frameworkSections.hasSites;
  const showNurseries = isAdmin || frameworkSections.hasNurseries;
  // Organisation members who are not on any project still get Reports once their organisation has a financial report.
  const [, { indexTotal: organisationFinancialReportCount }] = useFinancialReportIndex({
    filter: { organisationUuid: myOrg?.organisationId },
    pageNumber: 1,
    pageSize: 1,
    enabled: !isAdmin && !frameworkSections.hasReports && myOrg?.organisationId != null
  });
  const showReports = isAdmin || frameworkSections.hasReports || (organisationFinancialReportCount ?? 0) > 0;
  const showLoggedInFooter = router.pathname === "/home";
  const showSideNavigation = !ROUTES_WITHOUT_SIDE_NAVIGATION.includes(router.pathname);

  const managementLinks: SideNavigationLink[] = [
    ...(isAdmin
      ? []
      : [
          {
            navItem: "tasks" as const,
            href: "/tasks",
            icon: <TasksIcon boxSize={4} />,
            label: "Tasks",
            notificationValue: pendingTaskCount > 0 ? pendingTaskCount : undefined
          }
        ]),
    {
      navItem: "organization",
      href: isAdmin
        ? "/admin/organisation"
        : myOrg?.organisationId != null
        ? `/organization/${myOrg.organisationId}`
        : "/",
      icon: <OrganizationIcon boxSize={4} />,
      label: isAdmin ? "Organizations" : "My Organization"
    },
    {
      navItem: "projects",
      href: "/my-projects",
      activePaths: [
        "/my-projects",
        "/project",
        ...(profileOpenedFromProject ? [`/site/${router.query.uuid}`] : []),
        ...(nurseryOpenedFromProject ? [`/nursery/${router.query.uuid}`] : [])
      ],
      icon: <ProjectIcon boxSize={4} />,
      label: "Projects"
    },
    ...(showSites
      ? [
          {
            navItem: "sites" as const,
            href: isAdmin ? "/admin/site" : "/site",
            activePaths: profileOpenedFromProject ? [] : undefined,
            icon: <SiteIcon boxSize={4} />,
            label: "Sites"
          }
        ]
      : []),
    ...(isAdmin
      ? [
          {
            navItem: "polygons" as const,
            href: "/polygon-review",
            icon: <PolygonsIcon boxSize={4} />,
            label: "Polygons"
          }
        ]
      : []),
    ...(showNurseries
      ? [
          {
            navItem: "nurseries" as const,
            href: isAdmin ? "/admin/nursery" : "/nursery",
            activePaths: nurseryOpenedFromProject ? [] : undefined,
            icon: <NurseryIcon boxSize={4} />,
            label: "Nurseries"
          }
        ]
      : []),
    ...(showReports
      ? [
          {
            navItem: "reports" as const,
            href: isAdmin ? "/admin/projectReport" : "/reports?view=all",
            activePaths: isAdmin ? undefined : ["/reports"],
            icon: <ReportsIcon boxSize={4} />,
            label: "Reports"
          }
        ]
      : []),
    {
      navItem: "opportunities",
      href: "/opportunities",
      icon: <OpportunitiesIcon boxSize={4} />,
      label: "Opportunities"
    }
  ];
  const sideNavigationGroups: SideNavigationGroup[] = [
    {
      id: "management",
      links: isOrgPendingApproval(myOrg)
        ? managementLinks.filter(({ navItem }) => PENDING_APPROVAL_NAV_ITEMS.includes(navItem))
        : managementLinks
    }
  ];

  const isSideNavigationReady =
    data.isLoggedIn && showSideNavigation && myUser != null && (isAdmin || reportingFrameworksLoaded);

  useEffect(() => {
    // The side navigation is hidden below the Chakra `md` breakpoint (48em); only count it when it is rendered.
    if (!isSideNavigationReady || !window.matchMedia(SIDE_NAVIGATION_MEDIA_QUERY).matches) return;

    trackSideNavDisplayedOnce({
      navState: toSideNavState(isSidebarCollapseDisabled || getSidebarCollapsed()),
      visibleItems: sideNavigationGroups.flatMap(group => group.links.flatMap(link => link.navItem ?? [])),
      userRole
    });
    // Fires once per full page load; the helper ignores later runs, so route changes never re-fire it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isSideNavigationReady]);

  return (
    <Flex height="100vh" width="100%" flexDirection="column">
      <LayoutChromeScale />
      <Box className="shrink-0 [zoom:var(--layout-chrome-zoom,1)]">
        <Navbar mobileMenuGroups={data.isLoggedIn && showSideNavigation ? sideNavigationGroups : undefined} />
      </Box>
      {data.isLoggedIn ? (
        <Box className="grid min-h-0 flex-1 grid-cols-[auto_minmax(0,1fr)] grid-rows-[1fr_auto] overflow-auto [container-type:size]">
          {showSideNavigation && (
            <Flex
              display={{ base: "none", md: "flex" }}
              className="sticky top-0 col-start-1 row-span-2 row-start-1 h-[100cqh] self-start"
            >
              <Flex className="[zoom:var(--layout-chrome-zoom,1)]">
                <SideNavigation
                  collapsed={getSidebarCollapsed()}
                  onCollapsedChange={setSidebarCollapsed}
                  isCollapsedDisabled={isSidebarCollapseDisabled}
                  groups={sideNavigationGroups}
                  title={t("Management Panel")}
                />
              </Flex>
            </Flex>
          )}
          <Flex
            as="main"
            className={classNames(
              "col-start-2 row-start-1 min-w-0 flex-col",
              !showLoggedInFooter && "min-h-0 overflow-auto"
            )}
          >
            <Fragment key={pageResetKey}>{children}</Fragment>
          </Flex>
          {showLoggedInFooter && (
            <Footer className={classNames(FOOTER_CLASS_NAME, "relative z-10 col-span-2 col-start-1 row-start-2")} />
          )}
        </Box>
      ) : (
        <Flex as="main" className="min-h-0 flex-1 flex-col overflow-auto">
          <Fragment key={pageResetKey}>{children}</Fragment>
          <Footer className={FOOTER_CLASS_NAME} />
        </Flex>
      )}
    </Flex>
  );
};

const Layout: FC<PropsWithChildren> = ({ children }) => <LayoutContent>{children}</LayoutContent>;

export default Layout;
