import { Box, Flex, Grid } from "@chakra-ui/react";
import { useT } from "@transifex/react";
import { FC, useMemo, useState } from "react";

import {
  FinancialQuestionGroup,
  getFinancialQuestionGroups
} from "@/components/elements/Inputs/FinancialTableInput/types";
import StatusTag from "@/components/elements/StatusTag/StatusTag";
import PageContent from "@/components/extensive/PageElements/PageContent/PageContent";
import PageItem from "@/components/extensive/PageElements/PageItem/PageItem";
import { getShortPeriodLabel } from "@/components/extensive/WizardForm/utils";
import Loader from "@/components/generic/Loading/Loader";
import { FinancialReportFullDto } from "@/generated/v3/entityService/entityServiceSchemas";
import { getEntitySetupButtonLabel, getOverviewStatus } from "@/helpers/entity";
import { useGetEditEntityHandler } from "@/hooks/entity/useGetEditEntityHandler";
import { useEntityForm } from "@/hooks/useFormGet";
import EntitySetUpSection from "@/pages/project/[uuid]/tabs/EntitySetUpSection";
import { ChevronRightIcon } from "@/redesignComponents/foundations/Icons";
import {
  FinancialYearSummary,
  getExternalFinanceByYear,
  getFinancialYearSummaries,
  NON_PROFIT_ORGANISATION_TYPE
} from "@/utils/financialReport";

import AboutFinancialReport from "../components/overview/AboutFinancialReport";
import CurrentRatioChart from "../components/overview/CurrentRatioChart";
import ExternalFinanceChart from "../components/overview/ExternalFinanceChart";
import FinancialInsightsEmptyState from "../components/overview/FinancialInsightsEmptyState";
import NetProfitChart from "../components/overview/NetProfitChart";
import OperatingBudgetChart from "../components/overview/OperatingBudgetChart";
import RevenueChart from "../components/overview/RevenueChart";

// The summary values each financial question collects, used to tell whether its chart has data.
const GROUP_SUMMARY_KEYS: Partial<Record<FinancialQuestionGroup, (keyof FinancialYearSummary)[]>> = {
  profit: ["revenue", "expenses", "profit"],
  revenue: ["revenue"],
  budget: ["budget"],
  "current-ratio": ["currentRatio", "currentAssets", "currentLiabilities"]
};

type FinancialReportOverviewTabProps = {
  report: FinancialReportFullDto;
  onViewDetails: () => void;
};

export const getFinancialReportTitle = (report: FinancialReportFullDto) => {
  return report?.reportTitle != null && report?.reportTitle != "" ? report?.reportTitle?.match(/\d{4}/)?.[0] : "";
};

const FinancialReportOverviewTab: FC<FinancialReportOverviewTabProps> = ({ report, onViewDetails }) => {
  const t = useT();
  const [isReportSetupComplete, setIsReportSetupComplete] = useState(false);
  const editButtonLabel = getEntitySetupButtonLabel(t, report.status, isReportSetupComplete);
  const isEnterprise = report.organisationType !== NON_PROFIT_ORGANISATION_TYPE;
  const isReportDue = report.status === "due";

  const headerReportTitle = t("Financial Report - {year}", {
    year: report.yearOfReport ?? getShortPeriodLabel(report?.reportTitle!, true)
  });

  const { handleEdit, EditModals } = useGetEditEntityHandler({
    entityName: "financial-reports",
    entityUUID: report.uuid,
    entityStatus: report.status,
    updateRequestStatus: report.updateRequestStatus,
    entityTitle: "",
    reportTitle: headerReportTitle,
    feedback: report.feedback,
    reportOwner: { uuid: report.organisationUuid, name: report.organisationName },
    useStatusModal: true,
    useInformationRequiredModal: true
  });

  const statusTag = useMemo(
    () => <StatusTag size="small" status={getOverviewStatus(report.status, report.updateRequestStatus)} />,
    [report.status, report.updateRequestStatus]
  );

  // The charts follow the financial questions on the report's form.
  const { isLoading: isFormLoading, form } = useEntityForm("financialReports", report.uuid);
  const { formGroups, hasFundingTypes } = useMemo(() => {
    const questions = (form?.sections ?? []).flatMap(({ questions }) => questions);
    return {
      formGroups: questions
        .filter(({ inputType }) => inputType === "financialIndicators")
        .flatMap(({ collection }) => getFinancialQuestionGroups(collection).groups),
      hasFundingTypes: questions.some(({ inputType }) => inputType === "fundingType")
    };
  }, [form?.sections]);

  const { summaries, externalFinance, hasInsights } = useMemo(() => {
    // A due report has not been started, so any data it carries was prefilled from a previous period.
    if (isReportDue) return { summaries: [], externalFinance: [], hasInsights: false };

    const yearSummaries = getFinancialYearSummaries(report.financialCollection ?? [], report.currency);
    const externalFinanceByYear = getExternalFinanceByYear(
      report.fundingTypes ?? [],
      yearSummaries.map(({ year }) => year)
    );
    const summaryKeys = formGroups.flatMap(group => GROUP_SUMMARY_KEYS[group] ?? []);
    const hasIndicatorData = yearSummaries.some(summary => summaryKeys.some(key => summary[key] != null));

    return {
      summaries: yearSummaries,
      externalFinance: externalFinanceByYear,
      hasInsights: hasIndicatorData || (hasFundingTypes && externalFinanceByYear.some(({ amount }) => amount != null))
    };
  }, [formGroups, hasFundingTypes, isReportDue, report.currency, report.financialCollection, report.fundingTypes]);

  // Enterprise reports have a taller insights column, so the About section moves into the sidebar.
  const showAboutInSidebar = hasInsights && isEnterprise;

  return (
    <PageContent>
      {EditModals}
      <Flex gap={7} direction="column" width="100%">
        <Flex gap={7} direction={{ base: "column", lg: "row" }} alignItems={{ lg: "flex-start" }}>
          <PageItem
            title={t("Financial Insights")}
            flexProps={{ flex: 2, minWidth: 0, width: "100%" }}
            buttonProps={
              hasInsights
                ? {
                    variant: "secondary",
                    size: "small",
                    children: t("View Report Details"),
                    rightIcon: <ChevronRightIcon />,
                    onClick: onViewDetails
                  }
                : undefined
            }
          >
            {isFormLoading ? (
              <Loader className="h-32 w-full" />
            ) : hasInsights ? (
              <Grid templateColumns={{ base: "minmax(0, 1fr)", md: "repeat(2, minmax(0, 1fr))" }} gap={5}>
                {isEnterprise ? (
                  <>
                    {formGroups.includes("profit") && <NetProfitChart summaries={summaries} />}
                    {formGroups.includes("revenue") && <RevenueChart summaries={summaries} />}
                    {formGroups.includes("budget") && <OperatingBudgetChart summaries={summaries} />}
                    {formGroups.includes("current-ratio") && <CurrentRatioChart summaries={summaries} />}
                    {hasFundingTypes && (
                      <Box gridColumn="1 / -1" minWidth={0}>
                        <ExternalFinanceChart data={externalFinance} />
                      </Box>
                    )}
                  </>
                ) : (
                  <>
                    {formGroups.includes("budget") && <OperatingBudgetChart summaries={summaries} />}
                    {formGroups.includes("revenue") && <RevenueChart summaries={summaries} />}
                    {formGroups.includes("profit") && <NetProfitChart summaries={summaries} />}
                    {formGroups.includes("current-ratio") && <CurrentRatioChart summaries={summaries} />}
                    {hasFundingTypes && <ExternalFinanceChart data={externalFinance} />}
                  </>
                )}
              </Grid>
            ) : (
              <FinancialInsightsEmptyState isReportDue={isReportDue} />
            )}
          </PageItem>
          <Flex direction="column" gap={7} flex={1} minWidth={0} width="100%">
            <PageItem
              title={t("Financial Report")}
              flexProps={{ minWidth: 0, width: "100%", flex: "none" }}
              buttonProps={{
                variant: "primary",
                size: "small",
                children: editButtonLabel,
                rightIcon: <ChevronRightIcon />,
                onClick: () => handleEdit()
              }}
              tag={statusTag}
            >
              <Box backgroundColor="neutral.100" padding={5} borderRadius={1}>
                <EntitySetUpSection
                  onStatusChange={setIsReportSetupComplete}
                  onEditStep={handleEdit}
                  entity={report}
                  type="financialReports"
                  entityTitle={report.organisationName ?? ""}
                  reportTitle={report.reportTitle ?? ""}
                />
              </Box>
            </PageItem>
            {showAboutInSidebar && (
              <PageItem title={t("About Financial Report")} flexProps={{ flex: "none", width: "100%" }}>
                <AboutFinancialReport layout="stacked" isEnterprise={isEnterprise} />
              </PageItem>
            )}
          </Flex>
        </Flex>
        {!showAboutInSidebar && (
          <PageItem title={t("About Financial Report")} flexProps={{ width: "100%" }}>
            <AboutFinancialReport layout="split" isEnterprise={isEnterprise} />
          </PageItem>
        )}
      </Flex>
    </PageContent>
  );
};

export default FinancialReportOverviewTab;
