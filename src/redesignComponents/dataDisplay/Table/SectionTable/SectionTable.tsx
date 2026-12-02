import { Grid, Text } from "@chakra-ui/react";
import { FC, ReactNode } from "react";

import SectionTableCell from "./SectionTableCell";
import SectionTableHeaderCell from "./SectionTableHeaderCell";
import SectionTableTitle from "./SectionTableTitle";

export type SectionTableColumn = {
  key: string;
  label: string;
  width?: string;
  justify?: "flex-start" | "center";
};

export type SectionTableRow = {
  id: string;
  cells: Record<string, ReactNode>;
};

export type SectionTableProps = {
  title?: string;
  columns: SectionTableColumn[];
  rows: SectionTableRow[];
};

const SectionTable: FC<SectionTableProps> = ({ title, columns, rows }) => (
  <Grid
    templateColumns={columns.map(({ width }) => width ?? "minmax(0, 1fr)").join(" ")}
    columnGap="0.125rem"
    width="full"
    bg="neutral.100"
  >
    {title != null && <SectionTableTitle>{title}</SectionTableTitle>}
    {columns.map(({ key, label, justify }) => (
      <SectionTableHeaderCell key={key} justify={justify}>
        {label}
      </SectionTableHeaderCell>
    ))}
    {rows.flatMap(({ id, cells }) =>
      columns.map(({ key, justify }) => {
        const cell = cells[key];
        return (
          <SectionTableCell key={`${id}-${key}`} justify={justify} paddingX={3} paddingY={2.5}>
            {typeof cell === "string" || typeof cell === "number" ? (
              <Text textStyle="400" color="neutral.800">
                {cell}
              </Text>
            ) : (
              cell
            )}
          </SectionTableCell>
        );
      })
    )}
  </Grid>
);

export default SectionTable;
