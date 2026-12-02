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

/** Year-by-year SectionTable of financial values with the standard formatting for amounts, zeros and missing data. */
const FinancialTable: FC<FinancialTableProps> = ({ title, columns, rows, currencyCode }) => {
  const t = useT();

  const tableColumns = useMemo<SectionTableColumn[]>(
    () => [
      { key: YEAR_COLUMN_KEY, label: t("Year"), width: "12.5rem" },
      ...columns.map(({ key, label }) => ({ key, label }))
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
