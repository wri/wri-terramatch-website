import { Flex, TableCell, TableRow, Text } from "@chakra-ui/react";
import { useT } from "@transifex/react";
import { FC, useMemo } from "react";

import Table, { TableColumn } from "@/redesignComponents/dataDisplay/Table/Table";
import { FULL_WIDTH_TABLE_HEADER_STYLES } from "@/redesignComponents/dataDisplay/Table/tableStyles";
import { MIN_PAGE_SIZE_OPTION } from "@/redesignComponents/dataDisplay/Table/tableUtils";
import { FinancialValueFormat, FinancialYearRow, formatFinancialTableValue } from "@/utils/financialReport";

export type FinancialTableColumn = {
  key: string;
  label: string;
  format: FinancialValueFormat;
};

export type FinancialTableProps = {
  title?: string;
  columns: FinancialTableColumn[];
  rows: FinancialYearRow[];
  currencyCode?: string;
};

type FinancialTableRowData = {
  id: string;
  cells: Record<string, string>;
};

const YEAR_COLUMN_KEY = "year";

/** Year-by-year table of financial values with the standard formatting for amounts, zeros and missing data. */
const FinancialTable: FC<FinancialTableProps> = ({ title, columns, rows, currencyCode }) => {
  const t = useT();

  const tableColumns = useMemo<TableColumn[]>(
    () => [
      { key: YEAR_COLUMN_KEY, label: t("Year"), width: "12.5rem" },
      ...columns.map(({ key, label }) => ({ key, label }))
    ],
    [columns, t]
  );

  const data = useMemo<FinancialTableRowData[]>(
    () =>
      rows.map(({ year, values }) => ({
        id: String(year),
        cells: {
          [YEAR_COLUMN_KEY]: String(year),
          ...Object.fromEntries(
            columns.map(({ key, format }) => [
              key,
              formatFinancialTableValue(values[key] ?? null, format, currencyCode)
            ])
          )
        }
      })),
    [columns, currencyCode, rows]
  );

  return (
    <Flex direction="column" width="full">
      {title != null && (
        <Flex align="center" minHeight="2.75rem" paddingX={3} bg="primary.900">
          <Text textStyle="400-bold" color="neutral.100">
            {title}
          </Text>
        </Flex>
      )}
      <Table
        data={data}
        columns={tableColumns}
        variant="full-width"
        css={FULL_WIDTH_TABLE_HEADER_STYLES}
        totalItems={data.length}
        pageSize={Math.max(data.length, MIN_PAGE_SIZE_OPTION)}
        showItemCount={false}
        showPagination={false}
        renderRow={(row, context) => (
          <TableRow className={context?.className}>
            {tableColumns.map(({ key }) => (
              <TableCell key={key} {...context?.getCellProps(key)}>
                <Text textStyle="400" color="neutral.800">
                  {row.cells[key]}
                </Text>
              </TableCell>
            ))}
          </TableRow>
        )}
      />
    </Flex>
  );
};

export default FinancialTable;
