import { useCallback, useMemo, useState } from "react";

import type { BaseRow } from "./tableUtils";

type RowId = BaseRow["id"];

type TableSelection = {
  isAllSelected: boolean;
  /** The ticked rows or, when `isAllSelected`, the unticked ones. */
  rowIds: Set<RowId>;
};

const NO_SELECTION: TableSelection = { isAllSelected: false, rowIds: new Set() };
const ALL_SELECTED: TableSelection = { isAllSelected: true, rowIds: new Set() };
const NO_ROW_IDS: Set<RowId> = new Set();

type UseTableSelectAllParams<T extends BaseRow> = {
  pageRows: T[];
  totalCount: number;
};

export const useTableSelectAll = <T extends BaseRow>({ pageRows, totalCount }: UseTableSelectAllParams<T>) => {
  const [{ isAllSelected, rowIds }, setSelection] = useState(NO_SELECTION);

  const setRowsSelected = useCallback(
    (rows: T[], selected: boolean) =>
      setSelection(current => {
        const nextIds = new Set(current.rowIds);
        rows.forEach(({ id }) => {
          if (selected === current.isAllSelected) {
            nextIds.delete(id);
          } else {
            nextIds.add(id);
          }
        });
        const isEverythingExcluded = current.isAllSelected && nextIds.size >= totalCount;
        return isEverythingExcluded ? NO_SELECTION : { ...current, rowIds: nextIds };
      }),
    [totalCount]
  );

  const handleRowSelected = useCallback(
    (row: T, checked: boolean) => setRowsSelected([row], checked),
    [setRowsSelected]
  );
  const replaceSelection = useCallback((ids: Set<RowId>) => setSelection({ isAllSelected: false, rowIds: ids }), []);
  const selectAll = useCallback(() => setSelection(ALL_SELECTED), []);
  const clearSelection = useCallback(() => setSelection(NO_SELECTION), []);
  const handleAllItemsSelected = useCallback(
    (checked: boolean, rows: T[]) => {
      if (isAllSelected) {
        clearSelection();
      } else {
        setRowsSelected(rows, checked);
      }
    },
    [clearSelection, isAllSelected, setRowsSelected]
  );

  // Only the current page's rows are known when everything is selected.
  const selectedRowIds = useMemo(
    () => (isAllSelected ? new Set(pageRows.map(({ id }) => id).filter(id => !rowIds.has(id))) : rowIds),
    [isAllSelected, pageRows, rowIds]
  );
  const excludedRowIds = isAllSelected ? rowIds : NO_ROW_IDS;
  const excludedCount = excludedRowIds.size;
  const selectedCount = isAllSelected ? Math.max(totalCount - excludedCount, 0) : rowIds.size;
  const isPageFullySelected = pageRows.length > 0 && pageRows.every(({ id }) => selectedRowIds.has(id));
  const canSelectAll = selectedCount < totalCount && (isAllSelected || isPageFullySelected);

  const selectionHeaderProps = useMemo(
    () => ({
      selectedCount,
      totalCount,
      excludedCount,
      isAllSelected,
      canSelectAll,
      onSelectAll: selectAll,
      onUndo: clearSelection
    }),
    [canSelectAll, clearSelection, excludedCount, isAllSelected, selectAll, selectedCount, totalCount]
  );

  return {
    isAllSelected,
    selectedRowIds,
    excludedRowIds,
    selectedCount,
    selectionHeaderProps,
    replaceSelection,
    handleRowSelected,
    handleAllItemsSelected
  };
};
