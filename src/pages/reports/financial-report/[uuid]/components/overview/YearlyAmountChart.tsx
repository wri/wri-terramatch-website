import { Box } from "@chakra-ui/react";
import { useT } from "@transifex/react";
import { FC, useMemo } from "react";
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  TooltipProps,
  XAxis,
  YAxis
} from "recharts";

import ChartCard from "@/redesignComponents/dataDisplay/Charts/ChartCard";
import ChartEmptyState from "@/redesignComponents/dataDisplay/Charts/ChartEmptyState";
import ChartLegend from "@/redesignComponents/dataDisplay/Charts/ChartLegend";
import { CHART_AXIS_PROPS, CHART_COLORS, CHART_PLOT_HEIGHT } from "@/redesignComponents/dataDisplay/Charts/chartTheme";
import ChartTooltip from "@/redesignComponents/dataDisplay/Charts/ChartTooltip";
import { FinancialYearSummary, formatCompactUsd } from "@/utils/financialReport";

type YearlyAmountKey = "budget" | "revenue";

type YearlyAmountDatum = {
  year: number;
  amount: number | null;
  yearOverYearChange: number | null;
};

const CHANGE_DOT = { r: 3, fill: "white", stroke: CHART_COLORS.neutralActive, strokeWidth: 1.5 };

const formatPercentChange = (change: number) => `${change > 0 ? "+" : ""}${Math.round(change).toLocaleString()}%`;

type YearlyAmountTooltipProps = TooltipProps<number, string> & { amountLabel: string };

const YearlyAmountTooltip: FC<YearlyAmountTooltipProps> = ({ active, payload, amountLabel }) => {
  const t = useT();
  const datum = payload?.[0]?.payload as YearlyAmountDatum | undefined;
  if (active !== true || datum == null) return null;

  return (
    <ChartTooltip
      title={String(datum.year)}
      rows={[
        {
          label: amountLabel,
          value: datum.amount == null ? t("No data") : formatCompactUsd(datum.amount),
          color: CHART_COLORS.positive
        },
        {
          label: t("Year-over-year Change"),
          value: datum.yearOverYearChange == null ? t("No data") : formatPercentChange(datum.yearOverYearChange),
          color: CHART_COLORS.neutralActive
        }
      ]}
    />
  );
};

type YearlyAmountChartProps = {
  summaries: FinancialYearSummary[];
  amountKey: YearlyAmountKey;
  title: string;
  subtitle: string;
  amountLabel: string;
  legendLabel: string;
  emptyMessage: string;
};

/** One amount per year as bars, with the year-over-year change as a line (operating budget, revenue). */
const YearlyAmountChart: FC<YearlyAmountChartProps> = ({
  summaries,
  amountKey,
  title,
  subtitle,
  amountLabel,
  legendLabel,
  emptyMessage
}) => {
  const t = useT();

  const data = useMemo(
    () =>
      summaries.map<YearlyAmountDatum>((summary, index) => {
        const amount = summary[amountKey];
        const previous = summaries[index - 1]?.[amountKey];
        return {
          year: summary.year,
          amount,
          yearOverYearChange:
            amount == null || previous == null || previous === 0 ? null : ((amount - previous) / previous) * 100
        };
      }),
    [amountKey, summaries]
  );

  return (
    <ChartCard title={title} subtitle={subtitle}>
      {data.some(({ amount }) => amount != null) ? (
        <>
          <Box height={`${CHART_PLOT_HEIGHT}rem`} textStyle="200">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={data} barCategoryGap="12%" margin={{ top: 8, right: 0, bottom: 0, left: 0 }}>
                <CartesianGrid vertical={false} stroke={CHART_COLORS.grid} />
                <XAxis dataKey="year" {...CHART_AXIS_PROPS} />
                <YAxis yAxisId="amount" {...CHART_AXIS_PROPS} width={56} tickFormatter={formatCompactUsd} />
                <YAxis yAxisId="change" orientation="right" hide />
                <Tooltip
                  cursor={{ fill: CHART_COLORS.cursor }}
                  content={<YearlyAmountTooltip amountLabel={amountLabel} />}
                />
                <Bar yAxisId="amount" dataKey="amount" fill={CHART_COLORS.positive} />
                <Line
                  yAxisId="change"
                  dataKey="yearOverYearChange"
                  type="linear"
                  stroke={CHART_COLORS.neutralActive}
                  strokeWidth={1.5}
                  dot={CHANGE_DOT}
                  activeDot={CHANGE_DOT}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </Box>
          <ChartLegend
            items={[
              { label: legendLabel, color: CHART_COLORS.positive },
              { label: t("Year-over-year Change"), color: CHART_COLORS.neutralActive }
            ]}
          />
        </>
      ) : (
        <ChartEmptyState message={emptyMessage} />
      )}
    </ChartCard>
  );
};

export default YearlyAmountChart;
