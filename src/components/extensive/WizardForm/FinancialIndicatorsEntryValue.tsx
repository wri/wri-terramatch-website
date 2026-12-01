import { Flex, Link, TableCell, TableRow, Text } from "@chakra-ui/react";
import { useT } from "@transifex/react";
import { FC, useMemo } from "react";

import { FinancialIndicator } from "@/components/elements/Inputs/FinancialTableInput/types";
import FinancialTable, { FinancialTableColumn } from "@/redesignComponents/dataDisplay/Table/FinancialTable";
import Table, { TableColumn } from "@/redesignComponents/dataDisplay/Table/Table";
import { FULL_WIDTH_TABLE_HEADER_STYLES } from "@/redesignComponents/dataDisplay/Table/tableStyles";
import { MIN_PAGE_SIZE_OPTION } from "@/redesignComponents/dataDisplay/Table/tableUtils";
import { EMPTY_FINANCIAL_VALUE, getFinancialYearRows, getLocaleForIsoCurrency } from "@/utils/financialReport";

export const FINANCIAL_TABLE_GROUPS = {
  profit: ["revenue", "expenses", "profit"],
  budget: ["budget"],
  currentRatio: ["current-assets", "current-liabilities", "current-ratio"]
} as const;

export type FinancialTableGroup = keyof typeof FINANCIAL_TABLE_GROUPS;

const DOCUMENTATION_COLLECTION = "description-documents";

/** Documentation entries (one per year) that have at least a description, an exchange rate or a file. */
export const getDocumentationEntries = (indicators: FinancialIndicator[]) =>
  indicators
    .filter(
      ({ collection, description, exchangeRate, documentation }) =>
        collection === DOCUMENTATION_COLLECTION &&
        ((description ?? "").trim() !== "" || exchangeRate != null || (documentation ?? []).length > 0)
    )
    .sort((a, b) => (a.year ?? 0) - (b.year ?? 0));

type FinancialIndicatorsEntryValueProps = {
  indicators: FinancialIndicator[];
  years: number[];
  groups: FinancialTableGroup[];
  currencyCode?: string;
};

const FinancialIndicatorsEntryValue: FC<FinancialIndicatorsEntryValueProps> = ({
  indicators,
  years,
  groups,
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
      currentRatio: {
        title: t("Current Ratio"),
        columns: [
          { key: "current-assets", label: t("Current Assets"), format: "currency" },
          { key: "current-liabilities", label: t("Current Liabilities"), format: "currency" },
          { key: "current-ratio", label: t("Current Ratio"), format: "ratio" }
        ]
      }
    };
    return groups.map(group => ({
      group,
      ...sectionByGroup[group],
      rows: getFinancialYearRows(indicators, years, FINANCIAL_TABLE_GROUPS[group])
    }));
  }, [groups, indicators, t, years]);

  const documentation = useMemo(() => getDocumentationEntries(indicators), [indicators]);

  return (
    <Flex direction="column" gap={6} width="full" marginY={2}>
      {sections.map(({ group, title, columns, rows }) => (
        <FinancialTable key={group} title={title} columns={columns} rows={rows} currencyCode={currencyCode} />
      ))}
      {documentation.length > 0 && <DocumentationTable entries={documentation} currencyCode={currencyCode} />}
    </Flex>
  );
};

type DocumentationTableProps = {
  entries: FinancialIndicator[];
  currencyCode?: string;
};

const DocumentationTable: FC<DocumentationTableProps> = ({ entries, currencyCode }) => {
  const t = useT();

  const columns = useMemo<TableColumn[]>(
    () => [
      { key: "year", label: t("Year"), width: "12.5rem" },
      { key: "description", label: t("Description") },
      { key: "exchangeRate", label: t("Exchange Rate") },
      { key: "documentation", label: t("Documents") }
    ],
    [t]
  );

  const rows = useMemo(
    () =>
      entries.map(({ uuid, year, description, exchangeRate, documentation }) => ({
        id: uuid ?? String(year),
        year: String(year),
        description: (description ?? "").trim() === "" ? EMPTY_FINANCIAL_VALUE : description,
        exchangeRate:
          exchangeRate == null
            ? EMPTY_FINANCIAL_VALUE
            : exchangeRate.toLocaleString(getLocaleForIsoCurrency(currencyCode)),
        documentation: documentation ?? []
      })),
    [currencyCode, entries]
  );

  return (
    <Flex direction="column" gap={2} width="full">
      <Text textStyle="300-bold" color="primary.900">
        {t("Documentation")}
      </Text>
      <Table
        data={rows}
        columns={columns}
        variant="full-width"
        css={FULL_WIDTH_TABLE_HEADER_STYLES}
        totalItems={rows.length}
        pageSize={Math.max(rows.length, MIN_PAGE_SIZE_OPTION)}
        showItemCount={false}
        showPagination={false}
        renderRow={(row, context) => (
          <TableRow className={context?.className}>
            <TableCell {...context?.getCellProps("year")}>
              <Text textStyle="400" color="neutral.800">
                {row.year}
              </Text>
            </TableCell>
            <TableCell {...context?.getCellProps("description")}>
              <Text textStyle="400" color="neutral.800" whiteSpace="pre-line">
                {row.description}
              </Text>
            </TableCell>
            <TableCell {...context?.getCellProps("exchangeRate")}>
              <Text textStyle="400" color="neutral.800">
                {row.exchangeRate}
              </Text>
            </TableCell>
            <TableCell {...context?.getCellProps("documentation")}>
              {row.documentation.length === 0 ? (
                <Text textStyle="400" color="neutral.800">
                  {EMPTY_FINANCIAL_VALUE}
                </Text>
              ) : (
                <Flex direction="column" gap={1}>
                  {row.documentation.map(({ uuid, url, fileName }) => (
                    <Link key={uuid} href={url} target="_blank" rel="noopener noreferrer">
                      <Text textStyle="300" color="neutral.900" textDecoration="underline">
                        {fileName}
                      </Text>
                    </Link>
                  ))}
                </Flex>
              )}
            </TableCell>
          </TableRow>
        )}
      />
    </Flex>
  );
};

export default FinancialIndicatorsEntryValue;
