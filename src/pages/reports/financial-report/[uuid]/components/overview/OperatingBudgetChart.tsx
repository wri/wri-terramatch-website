import { useT } from "@transifex/react";
import { FC } from "react";

import { FinancialYearSummary } from "@/utils/financialReport";

import YearlyAmountChart from "./YearlyAmountChart";

type OperatingBudgetChartProps = {
  summaries: FinancialYearSummary[];
};

const OperatingBudgetChart: FC<OperatingBudgetChartProps> = ({ summaries }) => {
  const t = useT();
  return (
    <YearlyAmountChart
      summaries={summaries}
      amountKey="budget"
      title={t("Operating Budget")}
      subtitle={t("Annual operating budget (USD)")}
      amountLabel={t("Operating Budget")}
      legendLabel={t("Operating Budget (USD)")}
      emptyMessage={t("No operating budget has been reported yet.")}
    />
  );
};

export default OperatingBudgetChart;
