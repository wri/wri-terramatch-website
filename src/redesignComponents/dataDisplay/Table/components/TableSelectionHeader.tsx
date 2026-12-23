import { Flex, Text } from "@chakra-ui/react";
import { useT } from "@transifex/react";
import { FC, useMemo } from "react";

import Button from "@/redesignComponents/actions/Buttons/Button/Button";

export type TableSelectionHeaderLabels = {
  selected: (count: string) => string;
  allSelected: (total: string) => string;
  partiallySelected: (count: string, total: string) => string;
  excluded: (count: string) => string;
  selectAll: (total: string) => string;
  undo: string;
};

export type TableSelectionHeaderProps = {
  selectedCount: number;
  totalCount: number;
  excludedCount: number;
  isAllSelected: boolean;
  canSelectAll: boolean;
  onSelectAll: () => void;
  onUndo: () => void;
  labels?: Partial<TableSelectionHeaderLabels>;
};

const TableSelectionHeader: FC<TableSelectionHeaderProps> = ({
  selectedCount,
  totalCount,
  excludedCount,
  isAllSelected,
  canSelectAll,
  onSelectAll,
  onUndo,
  labels
}) => {
  const t = useT();
  const resolvedLabels = useMemo<TableSelectionHeaderLabels>(
    () => ({
      selected: count => t("{count} selected", { count }),
      allSelected: total => t("All {total} items that match the filters are selected", { total }),
      partiallySelected: (count, total) => t("{count} of {total} items selected", { count, total }),
      excluded: count => t("· {count} excluded", { count }),
      selectAll: total => t("Select all {total} items", { total }),
      undo: t("Undo"),
      ...labels
    }),
    [labels, t]
  );

  const hasExclusions = isAllSelected && excludedCount > 0;
  const isEverythingSelected = isAllSelected && excludedCount === 0;

  const selected = selectedCount.toLocaleString();
  const total = totalCount.toLocaleString();

  const label = isEverythingSelected
    ? resolvedLabels.allSelected(total)
    : isAllSelected
    ? resolvedLabels.partiallySelected(selected, total)
    : resolvedLabels.selected(selected);

  return (
    <Flex align="center" gap={3} minWidth={0}>
      <Text as="span" textStyle="400-bold" color="neutral.900" whiteSpace="nowrap">
        {label}
      </Text>
      {hasExclusions && (
        <Text as="span" textStyle="400" color="neutral.700" whiteSpace="nowrap">
          {resolvedLabels.excluded(excludedCount.toLocaleString())}
        </Text>
      )}
      {isEverythingSelected ? (
        <Button variant="outline" size="small" onClick={onUndo}>
          {resolvedLabels.undo}
        </Button>
      ) : (
        (canSelectAll || hasExclusions) && (
          <Button variant="outline" size="small" onClick={onSelectAll}>
            {resolvedLabels.selectAll(total)}
          </Button>
        )
      )}
    </Flex>
  );
};

export default TableSelectionHeader;
