import { Box, Grid } from "@chakra-ui/react";
import { FC, useMemo } from "react";

import { FinancialIndicatorDto, FundingTypeDto } from "@/generated/v3/userService/userServiceSchemas";
import CurrentRatioChart from "@/pages/reports/financial-report/[uuid]/components/overview/CurrentRatioChart";
import ExternalFinanceChart from "@/pages/reports/financial-report/[uuid]/components/overview/ExternalFinanceChart";
import NetProfitChart from "@/pages/reports/financial-report/[uuid]/components/overview/NetProfitChart";
import OperatingBudgetChart from "@/pages/reports/financial-report/[uuid]/components/overview/OperatingBudgetChart";
import {
  getExternalFinanceByYear,
  getFinancialYearSummaries,
  NON_PROFIT_ORGANISATION_TYPE
} from "@/utils/financialReport";

type FinancialChartsProps = {
  financialIndicators: FinancialIndicatorDto[];
  fundingTypes: FundingTypeDto[];
  currency: string | null;
  organisationType: string | null;
};

const FinancialCharts: FC<FinancialChartsProps> = ({
  financialIndicators,
  fundingTypes,
  currency,
  organisationType
}) => {
  const isEnterprise = organisationType !== NON_PROFIT_ORGANISATION_TYPE;

  const { summaries, externalFinance } = useMemo(() => {
    const yearSummaries = getFinancialYearSummaries(financialIndicators, currency);
    return {
      summaries: yearSummaries,
      externalFinance: getExternalFinanceByYear(
        fundingTypes,
        yearSummaries.map(({ year }) => year)
      )
    };
  }, [currency, financialIndicators, fundingTypes]);

  return (
    <Grid templateColumns={{ base: "minmax(0, 1fr)", md: "repeat(2, minmax(0, 1fr))" }} gap={4}>
      {isEnterprise ? (
        <>
          <NetProfitChart summaries={summaries} />
          <CurrentRatioChart summaries={summaries} />
          <Box gridColumn="1 / -1" minWidth={0}>
            <ExternalFinanceChart data={externalFinance} />
          </Box>
        </>
      ) : (
        <>
          <OperatingBudgetChart summaries={summaries} />
          <ExternalFinanceChart data={externalFinance} />
        </>
      )}
    </Grid>
  );
};

export default FinancialCharts;
