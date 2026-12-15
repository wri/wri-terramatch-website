import { Flex, Text } from "@chakra-ui/react";
import { useT } from "@transifex/react";
import { FC, useMemo } from "react";

import { FinancialIndicator } from "@/components/elements/Inputs/FinancialTableInput/types";
import AttachFileItem from "@/pages/project/[uuid]/components/AttachFileItem";
import FinancialTable, {
  FinancialTableColumn,
  SINGLE_VALUE_COLUMN_WIDTH,
  YEAR_COLUMN_WIDTH
} from "@/redesignComponents/dataDisplay/Table/FinancialTable";
import SectionTable, {
  SectionTableColumn,
  SectionTableRow
} from "@/redesignComponents/dataDisplay/Table/SectionTable/SectionTable";
import { getFinancialYearRows } from "@/utils/financialReport";

// Keyed by the collection options selectable on the form question.
export const FINANCIAL_TABLE_GROUPS = {
  profit: ["revenue", "expenses", "profit"],
  budget: ["budget"],
  revenue: ["revenue"],
  "current-ratio": ["current-assets", "current-liabilities", "current-ratio"],
  "exchange-rate": ["exchange-rate"]
} as const;

export type FinancialTableGroup = keyof typeof FINANCIAL_TABLE_GROUPS;

const DOCUMENTATION_COLLECTION = "description-documents";

export const getDocumentationEntries = (indicators: FinancialIndicator[]) =>
  indicators
    .filter(
      ({ collection, documentation }) =>
        collection === DOCUMENTATION_COLLECTION && documentation != null && documentation.length > 0
    )
    .sort((a, b) => (a.year ?? 0) - (b.year ?? 0));

type FinancialIndicatorsEntryValueProps = {
  indicators: FinancialIndicator[];
  years: number[];
  groups: FinancialTableGroup[];
  documentation: FinancialIndicator[];
  // The legacy question holds several tables, so each one needs its own title.
  showTitles: boolean;
  currencyCode?: string;
};

const FinancialIndicatorsEntryValue: FC<FinancialIndicatorsEntryValueProps> = ({
  indicators,
  years,
  groups,
  documentation,
  showTitles,
  currencyCode
}) => {
  const t = useT();

  const sections = useMemo(() => {
    const sectionByGroup: Record<FinancialTableGroup, { title: string; columns: FinancialTableColumn[] }> = {
      profit: {
        title: t("Profit Analysis (Revenue, Expenses, and Profit)"),
        columns: [
          { key: "revenue", label: t("Revenue"), format: "currency" },
          { key: "expenses", label: t("Expenses"), format: "currency" },
          { key: "profit", label: t("Profit"), format: "currency" }
        ]
      },
      budget: {
        title: t("Budget Analysis"),
        columns: [{ key: "budget", label: t("Budget"), format: "currency" }]
      },
      revenue: {
        title: t("Revenue Analysis"),
        columns: [{ key: "revenue", label: t("Revenue"), format: "currency" }]
      },
      "current-ratio": {
        title: t("Current Ratio"),
        columns: [
          { key: "current-assets", label: t("Current Assets"), format: "currency" },
          { key: "current-liabilities", label: t("Current Liabilities"), format: "currency" },
          { key: "current-ratio", label: t("Current Ratio"), format: "ratio" }
        ]
      },
      "exchange-rate": {
        title: t("Exchange Rate"),
        columns: [{ key: "exchange-rate", label: t("USD Exchange Rate"), format: "ratio" }]
      }
    };
    return groups.map(group => ({
      group,
      ...sectionByGroup[group],
      rows: getFinancialYearRows(indicators, years, FINANCIAL_TABLE_GROUPS[group])
    }));
  }, [groups, indicators, t, years]);

  return (
    <Flex direction="column" gap={6} width="full" marginY={2}>
      {sections.map(({ group, title, columns, rows }) => (
        <FinancialTable
          key={group}
          title={showTitles ? title : undefined}
          columns={columns}
          rows={rows}
          currencyCode={currencyCode}
        />
      ))}
      {documentation.length > 0 && <DocumentationTable entries={documentation} showTitle={showTitles} />}
    </Flex>
  );
};

type DocumentationTableProps = {
  entries: FinancialIndicator[];
  showTitle: boolean;
};

const DocumentationTable: FC<DocumentationTableProps> = ({ entries, showTitle }) => {
  const t = useT();

  const columns = useMemo<SectionTableColumn[]>(
    () => [
      { key: "year", label: t("Year"), width: YEAR_COLUMN_WIDTH },
      { key: "documentation", label: t("Document"), width: SINGLE_VALUE_COLUMN_WIDTH }
    ],
    [t]
  );

  const rows = useMemo<SectionTableRow[]>(
    () =>
      entries.map(({ uuid, year, documentation }) => ({
        id: uuid ?? String(year),
        cells: {
          year: String(year),
          documentation: (
            <Flex direction="column" gap={1}>
              {(documentation ?? []).map(({ uuid: fileUuid, url, fileName }) => (
                <AttachFileItem
                  key={fileUuid}
                  fileName={fileName}
                  onClick={() => window.open(url, "_blank", "noopener,noreferrer")}
                  showUploadedDate={false}
                />
              ))}
            </Flex>
          )
        }
      })),
    [entries]
  );

  return (
    <Flex direction="column" gap={2} width="full">
      {showTitle && (
        <Text textStyle="300-bold" color="primary.900">
          {t("Documentation")}
        </Text>
      )}
      <SectionTable columns={columns} rows={rows} />
    </Flex>
  );
};

export default FinancialIndicatorsEntryValue;
