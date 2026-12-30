import { ColumnDef } from "@tanstack/react-table";
import { useT } from "@transifex/react";
import { sortBy } from "lodash";
import { useMemo } from "react";
import { useShowContext } from "react-admin";

import Table from "@/components/elements/Table/Table";
import { VARIANT_TABLE_FINANCIAL_METRICS } from "@/components/elements/Table/TableVariants";
import Text from "@/components/elements/Text/Text";
import { getCurrencyOptions } from "@/constants/options/localCurrency";
import { getMonthOptions } from "@/constants/options/months";
import { Framework, toFramework, useFrameworkContext } from "@/context/framework.provider";
import WizardFormProvider, { FormFieldsProvider, FormModel, OrgFormDetails } from "@/context/wizardForm.provider";
import { FinancialIndicatorDto } from "@/generated/v3/userService/userServiceSchemas";
import { formatFinancialAmount, getCurrencySymbolPrefix, getLocaleForIsoCurrency } from "@/utils/financialReport";

import InformationTabRow from "../../InformationTab/components/InformationTabRow";

const COLLECTION_LABELS: Record<string, string> = {
  revenue: "Revenue",
  budget: "Budget",
  expenses: "Expenses",
  "current-assets": "Current Assets",
  "current-liabilities": "Current Liabilities",
  profit: "Profit",
  "current-ratio": "Current Ratio",
  "exchange-rate": "Exchange Rate",
  "description-documents": "Description Documents"
};

const NON_PROFIT_ORG_TYPE = "non-profit-organization";

function readStringField(obj: unknown, ...keys: string[]): string | null {
  if (obj == null || typeof obj !== "object") return null;
  const o = obj as Record<string, unknown>;
  for (const key of keys) {
    const v = o[key];
    if (typeof v === "string") return v;
  }
  return null;
}

const FinancialMetrics = ({
  title,
  data,
  years,
  fieldsProvider,
  model,
  orgDetails,
  values,
  orgModel = false
}: {
  /** The label of the form question, when the data comes from a question that holds a single table. */
  title?: string;
  data: FinancialIndicatorDto[];
  years?: number[];
  fieldsProvider?: FormFieldsProvider;
  model?: FormModel;
  orgDetails?: OrgFormDetails;
  values?: Record<string, unknown>;
  orgModel?: boolean;
}) => {
  const ctx = useShowContext();
  const { framework: contextFramework } = useFrameworkContext();
  const t = useT();
  const fincialReportData = ctx.record;

  const framework = useMemo(() => {
    if (contextFramework !== Framework.UNDEFINED) return contextFramework;
    return toFramework(readStringField(fincialReportData, "frameworkKey", "framework_key"));
  }, [contextFramework, fincialReportData]);

  const organisationType = useMemo(
    () => readStringField(fincialReportData, "organisationType", "organisation_type", "type"),
    [fincialReportData]
  );

  // A question with a single table already decides which metrics are shown.
  const showBudgetOnlyMetrics =
    title == null && framework === Framework.TF_NON_PROFITS && organisationType === NON_PROFIT_ORG_TYPE;

  const indicatorRows = useMemo(() => {
    if (!showBudgetOnlyMetrics) return data;

    // Revenue collected on its own (without expenses / profit) is shown alongside budget.
    const hasNetProfit = data.some(({ collection }) => collection === "expenses" || collection === "profit");
    return data.filter(({ collection }) => collection === "budget" || (!hasNetProfit && collection === "revenue"));
  }, [data, showBudgetOnlyMetrics]);

  const financialMetrics = Object?.values(
    indicatorRows?.reduce((acc, financial) => {
      if (financial?.collection === "description-documents") {
        return acc;
      }

      const collectionLabel = COLLECTION_LABELS[financial.collection] ?? financial.collection;
      const year = financial.year;
      const amount = financial.amount;

      if (!acc[collectionLabel]) {
        acc[collectionLabel] = { financialMetrics: collectionLabel };
      }

      const iso = fincialReportData?.currency;
      const isRatio = financial.collection === "current-ratio" || financial.collection === "exchange-rate";
      acc[collectionLabel][year] = isRatio
        ? Number(amount).toLocaleString(getLocaleForIsoCurrency(iso))
        : `${getCurrencySymbolPrefix(iso)} ${formatFinancialAmount(Number(amount), iso)}`.trim();

      return acc;
    }, {} as Record<string, Record<string, string>>) ?? []
  );

  const ColumnsTableFinancialMetrics: ColumnDef<any>[] = [
    {
      id: "financialMetrics",
      accessorKey: "financialMetrics",
      header: "Financial Metrics",
      enableSorting: false,
      meta: {
        width: "12.75rem",
        sticky: true,
        align: "left",
        style: {
          width: "11.75rem",
          minWidth: "11.75rem",
          maxWidth: "11.75rem",
          position: "sticky",
          left: "0",
          zIndex: "10"
        }
      }
    },
    ...(Array.isArray(years)
      ? sortBy(years).map(year => ({
          id: String(year),
          header: String(year),
          accessorKey: String(year),
          cell: ({ getValue }: any) => getValue() || "",
          meta: {
            align: "center" as const
          }
        }))
      : [])
  ];

  return (
    <div className="rounded-lg bg-white px-6 py-6 shadow-all">
      {orgModel && (
        <div className="mb-5 grid w-[70%] grid-cols-2 gap-6">
          <div className="flex flex-col gap-0">
            <Text variant="text-14-light" className="text-darkCustom-300">
              {t("Start of financial year (month)")}
            </Text>
            <Text variant="text-14">
              {getMonthOptions(t).find(opt => opt.value == fincialReportData?.finStartMonth)?.title ??
                t("Not Provided")}
            </Text>
          </div>
          <div className="flex flex-col gap-0">
            <Text variant="text-14-light" className="text-darkCustom-300">
              {t("Currency")}
            </Text>
            <Text variant="text-14">
              {getCurrencyOptions(t).find(opt => opt.value == fincialReportData?.currency)?.title ?? t("Not Provided")}
            </Text>
          </div>
        </div>
      )}
      {fieldsProvider != null && model != null && orgDetails != null && values != null ? (
        <div className="grid w-[150%] grid-cols-2">
          <WizardFormProvider fieldsProvider={fieldsProvider} models={model} orgDetails={orgDetails}>
            {fieldsProvider.stepIds().map(stepId => (
              <div key={stepId}>
                <InformationTabRow stepId={stepId} values={values} />
              </div>
            ))}
          </WizardFormProvider>
        </div>
      ) : null}
      {title != null && (
        <Text variant="text-16-bold" className="mb-5">
          {title}
        </Text>
      )}
      <div className="w-full max-w-[47.8vw] overflow-hidden lg:max-w-[57vw] wide:max-w-[65vw]">
        <Table
          columns={ColumnsTableFinancialMetrics}
          data={financialMetrics}
          getRowClassName={row => (row.isHeader ? "table-financial-metrics-header" : " table-financial-metrics")}
          variant={VARIANT_TABLE_FINANCIAL_METRICS}
        />
      </div>
    </div>
  );
};

export default FinancialMetrics;
