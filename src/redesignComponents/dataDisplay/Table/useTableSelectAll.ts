import { Dispatch, SetStateAction, useCallback, useEffect, useMemo, useState } from "react";

import type { BaseRow } from "./tableUtils";

type RowId = BaseRow["id"];

const NO_ROW_IDS: Set<RowId> = new Set();

type UseTableSelectAllParams<T extends BaseRow> = {
  pageRows: T[];
  totalCount: number;
  selectedRowIds: Set<RowId>;
  setSelectedRowIds: Dispatch<SetStateAction<Set<RowId>>>;
  onRowSelected: (row: T, checked: boolean) => void;
  onAllItemsSelected: (checked: boolean, pageRows: T[]) => void;
};

export const useTableSelectAll = <T extends BaseRow>({
  pageRows,
  totalCount,
  selectedRowIds,
  setSelectedRowIds,
  onRowSelected,
  onAllItemsSelected
}: UseTableSelectAllParams<T>) => {
  const [isAllSelected, setIsAllSelected] = useState(false);
  const [excludedRowIds, setExcludedRowIds] = useState<Set<RowId>>(NO_ROW_IDS);

  const exitSelectAll = useCallback(() => {
    setIsAllSelected(false);
    setExcludedRowIds(NO_ROW_IDS);
  }, []);

  useEffect(() => {
    if (!isAllSelected) return;
    setSelectedRowIds(current => {
      const missingIds = pageRows.map(({ id }) => id).filter(id => !current.has(id) && !excludedRowIds.has(id));
      return missingIds.length === 0 ? current : new Set([...current, ...missingIds]);
    });
  }, [excludedRowIds, isAllSelected, pageRows, setSelectedRowIds]);

  const replaceSelection = useCallback(
    (ids: Set<RowId>) => {
      exitSelectAll();
      setSelectedRowIds(ids);
    },
    [exitSelectAll, setSelectedRowIds]
  );

  const selectAll = useCallback(() => {
    setIsAllSelected(true);
    setExcludedRowIds(NO_ROW_IDS);
  }, []);

  const clearSelection = useCallback(() => replaceSelection(new Set()), [replaceSelection]);

  const handleRowSelected = useCallback(
    (row: T, checked: boolean) => {
      if (isAllSelected) {
        setExcludedRowIds(current => {
          const next = new Set(current);
          if (checked) {
            next.delete(row.id);
          } else {
            next.add(row.id);
          }
          return next;
        });
      }
      onRowSelected(row, checked);
    },
    [isAllSelected, onRowSelected]
  );

  const handleAllItemsSelected = useCallback(
    (checked: boolean, rows: T[]) => {
      if (isAllSelected) {
        clearSelection();
        return;
      }
      onAllItemsSelected(checked, rows);
    },
    [clearSelection, isAllSelected, onAllItemsSelected]
  );

  const isPageFullySelected = pageRows.length > 0 && pageRows.every(({ id }) => selectedRowIds.has(id));
  const canSelectAll = !isAllSelected && isPageFullySelected && totalCount > pageRows.length;
  const excludedCount = excludedRowIds.size;
  const selectedCount = isAllSelected ? Math.max(totalCount - excludedCount, 0) : selectedRowIds.size;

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
    excludedRowIds,
    selectedCount,
    selectionHeaderProps,
    replaceSelection,
    clearSelection,
    handleRowSelected,
    handleAllItemsSelected
  };
};
