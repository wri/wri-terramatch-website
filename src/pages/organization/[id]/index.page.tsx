import { Flex, Text } from "@chakra-ui/react";
import { useT } from "@transifex/react";
import { ReactElement, useCallback, useMemo } from "react";

import LoadingContainer from "@/components/generic/Loading/LoadingContainer";
import { useOrganisation, useOrganisationFinancialReports } from "@/connections/Organisation";
import Button from "@/redesignComponents/actions/Buttons/Button/Button";
import { OrganizationIcon } from "@/redesignComponents/foundations/Icons";
import { useRouter } from "@/router/useRouter";
import ResponsiveTypography from "@/styles/ResponsiveTypography";

import OrganizationDetailsTabContent from "./components/details/OrganizationDetailsTabContent";
import {
  FOCUS_FIELD_QUERY_PARAM,
  getOrganisationFinancialReportsUrl,
  ORGANISATION_PROJECTS_URL
} from "./components/organisationUrls";
import OrganizationBanner from "./components/OrganizationBanner";
import OverviewTabContent from "./components/overview/OverviewTabContent";
import TeamTabContent from "./components/team/TeamTabContent";

type TabItem = {
  key: string;
  title: string;
  body: ReactElement;
};

const OrganizationPage = () => {
  const router = useRouter();
  const organizationId = router.query.id as string;
  const t = useT();

  const [loaded, { data: organisation, isLoading: organizationLoading }] = useOrganisation({
    id: organizationId,
    sideloads: [
      "media",
      "financialCollection",
      "financialReport",
      "fundingTypes",
      "leadership",
      "ownershipStakes",
      "treeSpeciesHistorical"
    ]
  });

  const [, { financialReports }] = useOrganisationFinancialReports({ organisationUuid: organizationId });
  const hasFinancialReports = financialReports.length > 0;
  const hasProjects = (organisation?.totalProjects ?? 0) > 0;

  const currentTab = (router.query.tab as string) ?? "overview";
  const focusFieldName = router.query[FOCUS_FIELD_QUERY_PARAM] as string | undefined;
  const pageTitle = organisation?.name?.trim() ?? t("My Organization");

  const navigateToTab = useCallback(
    (tab: string, params?: Record<string, string>) => {
      const query = new URLSearchParams({ ...params, tab }).toString();
      router.push(`/organization/${organizationId}?${query}`, undefined, { shallow: true });
    },
    [organizationId, router]
  );

  const gotoTeamMembers = useCallback(() => navigateToTab("team"), [navigateToTab]);
  const selectTab = useCallback((tab: string) => navigateToTab(tab), [navigateToTab]);

  const goToFinancialReports = useCallback(
    () => router.push(getOrganisationFinancialReportsUrl(organizationId)),
    [organizationId, router]
  );

  const goToProjects = useCallback(() => router.push(ORGANISATION_PROJECTS_URL), [router]);

  const tabItems = useMemo<TabItem[]>(
    () => [
      {
        key: "overview",
        title: t("Overview"),
        body: <OverviewTabContent organization={organisation ?? undefined} navigateToTab={navigateToTab} />
      },
      {
        key: "organization_details",
        title: t("Organization Details"),
        body: <OrganizationDetailsTabContent organization={organisation ?? undefined} focusFieldName={focusFieldName} />
      },
      {
        key: "team",
        title: t("Team Members"),
        body: <TeamTabContent />
      }
    ],
    [focusFieldName, navigateToTab, organisation, t]
  );

  const activeTab = tabItems.some(tab => tab.key === currentTab) ? currentTab : "overview";

  return (
    <LoadingContainer loading={!loaded || organizationLoading}>
      <ResponsiveTypography />
      <title>{pageTitle}</title>

      <div className="contents [&>div:last-child]:!top-[2.5625rem] mobile:[&>div:last-child]:!top-[4.0625rem]">
        <OrganizationBanner
          organization={organisation ?? undefined}
          gotoTeamMembers={gotoTeamMembers}
          breadcrumbs={[
            {
              label: t("Organization"),
              link: `/organization/${organizationId}`,
              icon: <OrganizationIcon className="!text-theme-primary-900" />
            }
          ]}
          suffix={
            (hasFinancialReports || hasProjects) && (
              <Flex alignItems="center" gap={1.5}>
                {hasFinancialReports && (
                  <Button
                    variant="borderless"
                    size="small"
                    className="underline underline-offset-2"
                    onClick={goToFinancialReports}
                  >
                    {t("Financial Reports")}
                  </Button>
                )}
                {hasFinancialReports && hasProjects && (
                  <Text as="span" textStyle="300" color="neutral.300">
                    |
                  </Text>
                )}
                {hasProjects && (
                  <Button
                    variant="borderless"
                    size="small"
                    className="underline underline-offset-2"
                    onClick={goToProjects}
                  >
                    {t("Projects")}
                  </Button>
                )}
              </Flex>
            )
          }
          toolbar={{
            tabBar: {
              tabs: tabItems.map(tab => ({ value: tab.key, label: tab.title })),
              defaultValue: activeTab,
              onTabClick: selectTab
            }
          }}
        />
      </div>

      <div className="flex flex-1">{tabItems.find(tab => tab.key === activeTab)?.body}</div>
    </LoadingContainer>
  );
};

export default OrganizationPage;
