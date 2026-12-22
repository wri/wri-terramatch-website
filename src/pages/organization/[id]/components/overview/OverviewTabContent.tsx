import { Box, Flex, Spinner, Text } from "@chakra-ui/react";
import { useT } from "@transifex/react";
import { FC, useCallback } from "react";

import PageContent from "@/components/extensive/PageElements/PageContent/PageContent";
import PageItem from "@/components/extensive/PageElements/PageItem/PageItem";
import {
  FinancialIndicatorDto,
  FundingTypeDto,
  OrganisationFullDto
} from "@/generated/v3/userService/userServiceSchemas";
import Button from "@/redesignComponents/actions/Buttons/Button/Button";
import { ChevronRightIcon, InfoIcon } from "@/redesignComponents/foundations/Icons";
import InlineMessage from "@/redesignComponents/status/InlineMessage/InlineMessage";
import { useRouter } from "@/router/useRouter";

import { FOCUS_FIELD_QUERY_PARAM, getOrganisationEditUrl, ORGANISATION_PROJECTS_URL } from "../organisationUrls";
import { useOrganisationFormSections } from "../useOrganisationFormSections";
import About from "./About";
import FinancialCharts from "./FinancialCharts";
import KeyIndicatorsInsights from "./KeyIndicatorsInsights";
import OrganizationSetUpSection from "./OrganizationSetUpSection";
import { useOrganisationOverview } from "./useOrganisationOverview";

const SUPPORT_EMAIL = "info@terramatch.org";
const NO_FINANCIAL_INDICATORS: FinancialIndicatorDto[] = [];
const NO_FUNDING_TYPES: FundingTypeDto[] = [];

type OverviewTabContentProps = {
  organization?: OrganisationFullDto;
  navigateToTab: (tab: string, params?: Record<string, string>) => void;
};

const DESCRIPTION_LINKED_FIELD_KEY = "org-description";

const OverviewTabContent: FC<OverviewTabContentProps> = ({ organization, navigateToTab }) => {
  const t = useT();
  const router = useRouter();
  const organisationUuid = organization?.uuid;

  const {
    description,
    type,
    currency,
    totalProjects,
    projectsLoaded,
    projects,
    isMissingProjectAccess,
    financialIndicators,
    fundingTypes,
    latestReportUuid
  } = useOrganisationOverview(organization);
  const { isReady: sectionsReady, fieldsProvider, sections } = useOrganisationFormSections(organisationUuid);
  const hasDescription = description != null && description.trim() !== "";
  const firstUnstartedSection = sections.find(({ started }) => !started);

  const editSection = useCallback(
    (sectionId?: string) => {
      if (organisationUuid != null) router.push(getOrganisationEditUrl(organisationUuid, sectionId));
    },
    [organisationUuid, router]
  );
  const continueSetUp = useCallback(() => editSection(firstUnstartedSection?.id), [editSection, firstUnstartedSection]);
  const addInformation = useCallback(() => editSection(sections[0]?.id), [editSection, sections]);

  // Read More opens the Details tab at the form field the About text comes from.
  const descriptionFieldName = fieldsProvider.fieldByKey(DESCRIPTION_LINKED_FIELD_KEY)?.name;
  const goToDescription = useCallback(
    () =>
      navigateToTab(
        "organization_details",
        descriptionFieldName == null ? undefined : { [FOCUS_FIELD_QUERY_PARAM]: descriptionFieldName }
      ),
    [descriptionFieldName, navigateToTab]
  );
  const goToProjects = useCallback(() => router.push(ORGANISATION_PROJECTS_URL), [router]);
  const goToLatestReport = useCallback(() => {
    if (latestReportUuid != null) router.push(`/reports/financial-report/${latestReportUuid}`);
  }, [latestReportUuid, router]);

  return (
    <PageContent>
      <Flex gap={7} className="flex-col sm:flex-row">
        <Flex className="flex-[2] flex-col gap-7 mobile:flex-[1]">
          <PageItem
            title={t("About")}
            buttonProps={
              hasDescription
                ? {
                    variant: "secondary",
                    size: "small",
                    children: t("Read More"),
                    rightIcon: <ChevronRightIcon />,
                    onClick: goToDescription
                  }
                : undefined
            }
          >
            <About description={hasDescription ? description : null} onAddInformation={addInformation} />
          </PageItem>
          <PageItem title={t("Key Indicators & Insights")} flexProps={{ gap: 2 }}>
            {totalProjects > 0 ? (
              <Flex alignItems="center" gap={1}>
                <Text textStyle="200" color="neutral.700">
                  {t("Across")}
                </Text>
                <Button type="button" variant="borderless" size="small" onClick={goToProjects}>
                  {totalProjects === 1 ? t("1 Project") : t("{count} Projects", { count: totalProjects })}
                </Button>
              </Flex>
            ) : (
              <Text textStyle="200" color="neutral.700">
                {t("Across Projects")}
              </Text>
            )}
            {isMissingProjectAccess && (
              <InlineMessage
                variant="info-white"
                size="small-full-width"
                icon={<InfoIcon />}
                label={
                  <>
                    {t("Find project level metrics within the individual profile(s) on the Projects page.")}
                    <br />
                    {t("If you need access to a project, contact TerraMatch Support at {email}.", {
                      email: (
                        <a href={`mailto:${SUPPORT_EMAIL}`} className="underline">
                          {SUPPORT_EMAIL}
                        </a>
                      )
                    })}
                  </>
                }
              />
            )}
            {projectsLoaded && <KeyIndicatorsInsights projects={projects} />}
          </PageItem>
          <PageItem
            title={t("Organization Financials")}
            flexProps={{ gap: 2 }}
            buttonProps={
              latestReportUuid != null
                ? {
                    variant: "secondary",
                    size: "small",
                    children: t("View Latest Report"),
                    rightIcon: <ChevronRightIcon />,
                    onClick: goToLatestReport
                  }
                : undefined
            }
          >
            <Text textStyle="200" color="neutral.700">
              {t("Annual figures for the whole organization, from its financial history")}
            </Text>
            <FinancialCharts
              financialIndicators={latestReportUuid == null ? NO_FINANCIAL_INDICATORS : financialIndicators}
              fundingTypes={latestReportUuid == null ? NO_FUNDING_TYPES : fundingTypes}
              currency={currency}
              organisationType={type}
            />
          </PageItem>
        </Flex>
        <PageItem
          flexProps={{ width: "fit-content", overflow: "hidden" }}
          className="!w-full !max-w-full flex-[1] sm:!w-[30%] sm:!max-w-[30%]"
          title={t("Organization Set Up")}
          classNameRightSectionHeader="mobile:!w-fit"
          buttonProps={{
            variant: "primary",
            size: "small",
            children: firstUnstartedSection == null ? t("Edit") : t("Continue"),
            rightIcon: <ChevronRightIcon boxSize={4} />,
            onClick: continueSetUp
          }}
        >
          <Box backgroundColor="neutral.100" padding={5} borderRadius={1}>
            {sectionsReady ? (
              <OrganizationSetUpSection sections={sections} onEditSection={editSection} />
            ) : (
              <Flex alignItems="center" justifyContent="center" minHeight="120px">
                <Spinner size="sm" />
              </Flex>
            )}
          </Box>
        </PageItem>
      </Flex>
    </PageContent>
  );
};

export default OverviewTabContent;
