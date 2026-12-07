import { useT } from "@transifex/react";
import { FC, useMemo } from "react";

import SectionTable, {
  SectionTableColumn,
  SectionTableRow
} from "@/redesignComponents/dataDisplay/Table/SectionTable/SectionTable";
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

const YEAR_COLUMN_KEY = "year";

export const YEAR_COLUMN_WIDTH = "12.5rem";

export const SINGLE_VALUE_COLUMN_WIDTH = "minmax(25rem, max-content)";

const FinancialTable: FC<FinancialTableProps> = ({ title, columns, rows, currencyCode }) => {
  const t = useT();

  const tableColumns = useMemo<SectionTableColumn[]>(
    () => [
      { key: YEAR_COLUMN_KEY, label: t("Year"), width: YEAR_COLUMN_WIDTH },
      ...(columns.length === 1 ? [{ ...columns[0], width: SINGLE_VALUE_COLUMN_WIDTH }] : columns)
    ],
    [columns, t]
  );

  const tableRows = useMemo<SectionTableRow[]>(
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

  return <SectionTable title={title} columns={tableColumns} rows={tableRows} />;
};

export default FinancialTable;
