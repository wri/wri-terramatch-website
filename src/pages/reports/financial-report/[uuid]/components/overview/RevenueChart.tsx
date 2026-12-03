import { useT } from "@transifex/react";
import { FC } from "react";

import { FinancialYearSummary } from "@/utils/financialReport";

import YearlyAmountChart from "./YearlyAmountChart";

type RevenueChartProps = {
  summaries: FinancialYearSummary[];
};

const RevenueChart: FC<RevenueChartProps> = ({ summaries }) => {
  const t = useT();
  return (
    <YearlyAmountChart
      summaries={summaries}
      amountKey="revenue"
      title={t("Revenue")}
      subtitle={t("Annual revenue (USD)")}
      amountLabel={t("Revenue")}
      legendLabel={t("Revenue (USD)")}
      emptyMessage={t("No revenue has been reported yet.")}
    />
  );
};

export default RevenueChart;
