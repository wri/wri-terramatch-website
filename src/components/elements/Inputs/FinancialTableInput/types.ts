import { debounce, Dictionary, sortBy } from "lodash";
import { useEffect, useMemo } from "react";
import { UseControllerProps, UseFormReturn } from "react-hook-form";
import { v4 as uuidv4 } from "uuid";

import { DataTableProps } from "@/components/elements/Inputs/DataTable/DataTable";
import { FinancialIndicatorDto } from "@/generated/v3/entityService/entityServiceSchemas";
import { UploadedFile } from "@/types/common";
import { formatFinancialAmount, getCurrencySymbolPrefix } from "@/utils/financialReport";

export type BaseYearlyData = {
  uuid: string | null;
  year: string | number;
};

export type ForProfitAnalysisData = BaseYearlyData & {
  revenue: number;
  expenses: number;
  profit: string;
  revenueUuid: string | null;
  expensesUuid: string | null;
  profitUuid: string | null;
  [key: string]: string | number | null;
};

export type NonProfitAnalysisData = BaseYearlyData & {
  budget: number;
  budgetUuid: string | null;
  [key: string]: string | number | null;
};

export type RevenueAnalysisData = BaseYearlyData & {
  revenue: number;
  revenueUuid: string | null;
  [key: string]: string | number | null;
};

export type CurrentRatioData = BaseYearlyData & {
  currentAssets: number;
  currentLiabilities: number;
  currentRatio: number;
  currentAssetsUuid: string | null;
  currentLiabilitiesUuid: string | null;
  currentRatioUuid: string | null;
  [key: string]: string | number | null;
};

export type ExchangeRateData = BaseYearlyData & {
  exchangeRate: number | null;
  exchangeRateUuid: string | null;
  [key: string]: string | number | null;
};

export type UseDebouncedChangeProps<T> = {
  value: T;
  delay?: number;
  onDebouncedChange: (val: T) => void;
};

export type HandleChangePayload = {
  value: string | number | null | File[] | UploadedFile[];
  row: number;
  cell: number;
};

export type FinancialRow = {
  [key: string]: string | number | any;
};

export type DocumentationData = {
  uuid: string | null;
  year: number;
  documentation: UploadedFile[];
  description: string;
  exchangeRate: number | null;
  [key: string]: string | number | null | UploadedFile[];
};

type DocumentationFileLike = {
  uuid?: string | null;
  uploadState?: { isLoading?: boolean; error?: string | null };
};

/**
 * A documentation year only satisfies `required` when at least one file actually landed on the
 * server. Failed uploads (no UUID / error state) must not clear the required validation.
 */
export const hasRequiredDocumentationFiles = (
  files: DocumentationFileLike[] | null | undefined,
  { includePending = false }: { includePending?: boolean } = {}
) => {
  if (!Array.isArray(files) || files.length === 0) return false;
  return files.some(file => {
    if (includePending && file.uploadState?.isLoading === true) return true;
    return file.uuid != null && file.uploadState?.error == null;
  });
};

export type FinancialIndicatorTableData = {
  forProfitAnalysisData: ForProfitAnalysisData[];
  nonProfitAnalysisData: NonProfitAnalysisData[];
  revenueAnalysisData: RevenueAnalysisData[];
  currentRatioData: CurrentRatioData[];
  documentationData: DocumentationData[];
  exchangeRateData: ExchangeRateData[];
};

export const FINANCIAL_QUESTION_GROUPS = [
  "budget",
  "current-ratio",
  "documentation",
  "exchange-rate",
  "profit",
  "revenue"
] as const;

export type FinancialQuestionGroup = (typeof FINANCIAL_QUESTION_GROUPS)[number];

const isFinancialQuestionGroup = (value: unknown): value is FinancialQuestionGroup =>
  typeof value === "string" && (FINANCIAL_QUESTION_GROUPS as readonly string[]).includes(value);

/**
 * A financial overview question owns a single group, stored as its collection. The legacy financial
 * indicators question stores a JSON array of the groups selected in the form builder, and always
 * includes documentation (with the exchange rate on each documentation row).
 */
export const getFinancialQuestionGroups = (
  collection: string | null | undefined
): { groups: FinancialQuestionGroup[]; isLegacy: boolean } => {
  if (isFinancialQuestionGroup(collection)) return { groups: [collection], isLegacy: false };

  let selected: unknown;
  try {
    selected = JSON.parse(collection ?? "[]");
  } catch {
    selected = [];
  }
  const groups = Array.isArray(selected) ? selected.filter(isFinancialQuestionGroup) : [];
  return { groups: [...groups, "documentation"], isLegacy: true };
};

export const PROFIT_ANALYSIS_COLUMNS = ["year", "revenue", "expenses", "profit"];
export const NON_PROFILE_ANALYSIS_COLUMNS = ["year", "budget"];
export const REVENUE_ANALYSIS_COLUMNS = ["year", "revenue"];
export const CURRENT_RATIO_COLUMNS = ["year", "currentAssets", "currentLiabilities", "currentRatio"];
export const DOCUMENTATION_COLUMNS = ["year", "description", "exchangeRate", "documentation"];
export const EXCHANGE_RATE_COLUMNS = ["year", "exchangeRate"];

export function useDebouncedChange<T>({ value, delay = 700, onDebouncedChange }: UseDebouncedChangeProps<T>) {
  const debouncedFn = useMemo(() => debounce(onDebouncedChange, delay), [onDebouncedChange, delay]);

  useEffect(() => {
    if (value !== undefined) {
      debouncedFn(value);
    }
    return () => {
      debouncedFn.cancel();
    };
  }, [value, debouncedFn]);
}

export interface RHFFinancialIndicatorsDataTableProps
  extends Omit<DataTableProps<any>, "value" | "onChange" | "fieldsProvider" | "addButtonCaption" | "tableColumns">,
    UseControllerProps {
  onChangeCapture?: () => void;
  formHook?: UseFormReturn;
  years?: Array<number>;
  collection?: string;
}

export type FinancialIndicator = Partial<Omit<FinancialIndicatorDto, "entityType" | "entityUuid" | "documentation">> & {
  uuid?: string;
  startMonth?: number | null;
  currency?: string | null;
  documentation?: UploadedFile[];
};

export function formatFinancialData(
  rawData: FinancialIndicator[] | undefined,
  years: number[] | undefined,
  currency: string | number
): FinancialIndicatorTableData {
  const currencyKey = String(currency ?? "");
  const profitCollections = ["revenue", "expenses", "profit"];
  const nonProfitCollections = ["budget"];
  const ratioCollections = ["current-assets", "current-liabilities", "current-ratio"];
  const documentationCollections = ["description-documents"];
  const exchangeRateCollections = ["exchange-rate"];

  const groupedData: {
    forProfitAnalysisData: Record<number, Record<string, FinancialIndicator>>;
    nonProfitAnalysisData: Record<number, Record<string, FinancialIndicator>>;
    currentRatioData: Record<number, Record<string, FinancialIndicator>>;
    documentationData: Record<number, FinancialIndicator>;
    exchangeRateData: Record<number, FinancialIndicator>;
  } = {
    forProfitAnalysisData: {},
    nonProfitAnalysisData: {},
    currentRatioData: {},
    documentationData: {},
    exchangeRateData: {}
  };

  if (Array.isArray(rawData)) {
    rawData.forEach(item => {
      const { year, collection } = item;
      if (year == null || collection == null) return;

      if (profitCollections.includes(collection)) {
        if (groupedData.forProfitAnalysisData[year] == null) groupedData.forProfitAnalysisData[year] = {};
        groupedData.forProfitAnalysisData[year][collection] = item;
      } else if (nonProfitCollections.includes(collection)) {
        if (!groupedData.nonProfitAnalysisData[year]) groupedData.nonProfitAnalysisData[year] = {};
        groupedData.nonProfitAnalysisData[year][collection] = item;
      } else if (ratioCollections.includes(collection)) {
        if (!groupedData.currentRatioData[year]) groupedData.currentRatioData[year] = {};
        groupedData.currentRatioData[year][collection] = item;
      } else if (documentationCollections.includes(collection)) {
        groupedData.documentationData[year] = { ...item };
      } else if (exchangeRateCollections.includes(collection)) {
        groupedData.exchangeRateData[year] = item;
      }
    });
  }

  const formatCurrency = (value: number | null | undefined) => {
    if (value == null || !Number.isFinite(value)) {
      return undefined;
    }
    const sym = getCurrencySymbolPrefix(currencyKey);
    const num = formatFinancialAmount(value, currencyKey);
    return sym ? `${sym} ${num}` : num;
  };

  // Forms saved before the years were sorted on save can hold them in the order they were picked.
  const sortedYears = years == null ? undefined : sortBy(years);

  return {
    forProfitAnalysisData:
      sortedYears?.map(year => {
        const row: Dictionary<FinancialIndicator> = groupedData.forProfitAnalysisData[year] ?? {};
        return {
          uuid: row.revenue?.uuid ?? row.expenses?.uuid ?? row.profit?.uuid ?? uuidv4(),
          year,
          revenue: row.revenue?.amount ?? 0,
          expenses: row.expenses?.amount ?? 0,
          profit: formatCurrency(row.profit?.amount) ?? "0",
          revenueUuid: row.revenue?.uuid ?? null,
          expensesUuid: row.expenses?.uuid ?? null,
          profitUuid: row.profit?.uuid ?? null
        };
      }) ?? [],
    nonProfitAnalysisData:
      sortedYears?.map(year => {
        const row = groupedData.nonProfitAnalysisData[year] ?? {};
        return {
          uuid: row.budget?.uuid ?? uuidv4(),
          year,
          budget: row.budget?.amount ?? 0,
          budgetUuid: row.budget?.uuid ?? null
        };
      }) ?? [],
    // Standalone revenue shares the "revenue" collection with the net profit section; only one of the
    // two sections is ever enabled on a given question.
    revenueAnalysisData:
      sortedYears?.map(year => {
        const revenue = groupedData.forProfitAnalysisData[year]?.revenue;
        return {
          uuid: revenue?.uuid ?? uuidv4(),
          year,
          revenue: revenue?.amount ?? 0,
          revenueUuid: revenue?.uuid ?? null
        };
      }) ?? [],
    currentRatioData:
      sortedYears?.map(year => {
        const row: Dictionary<FinancialIndicator> = groupedData.currentRatioData[year] ?? {};
        return {
          uuid:
            row["current-assets"]?.uuid ?? row["current-liabilities"]?.uuid ?? row["current-ratio"]?.uuid ?? uuidv4(),
          year,
          currentAssets: row["current-assets"]?.amount ?? 0,
          currentLiabilities: row["current-liabilities"]?.amount ?? 0,
          currentRatio: row["current-ratio"]?.amount ?? 0,
          currentAssetsUuid: row["current-assets"]?.uuid ?? null,
          currentLiabilitiesUuid: row["current-liabilities"]?.uuid ?? null,
          currentRatioUuid: row["current-ratio"]?.uuid ?? null
        };
      }) ?? [],
    documentationData:
      sortedYears?.map((year): DocumentationData => {
        const row = groupedData.documentationData[year];
        const emptyDoc: DocumentationData = {
          uuid: uuidv4(),
          year,
          documentation: [],
          description: "",
          exchangeRate: null
        };
        if (row == null) {
          return emptyDoc;
        }
        return {
          uuid: row.uuid ?? uuidv4(),
          year,
          documentation: row.documentation ?? [],
          description: row.description ?? "",
          exchangeRate: row.exchangeRate ?? null
        };
      }) ?? [],
    exchangeRateData:
      sortedYears?.map(year => {
        const row = groupedData.exchangeRateData[year];
        return {
          uuid: row?.uuid ?? uuidv4(),
          year,
          exchangeRate: row?.amount ?? null,
          exchangeRateUuid: row?.uuid ?? null
        };
      }) ?? []
  };
}
