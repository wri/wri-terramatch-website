import { type SystemStyleObject, Box, Flex } from "@chakra-ui/react";
import { Table as WriTable } from "@worldresources/wri-design-systems";
import React, { Ref, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";

import LoadingTable from "@/redesignComponents/dataDisplay/Table/components/LoadingTable";
import PaginationTable from "@/redesignComponents/navigation/Pagination/PaginationTable";

import TableSortMenu from "./components/TableSortMenu";
import { findHorizontalScrollContainer } from "./findHorizontalScrollContainer";
import { scrollToElementTop, TABLE_SCROLL_ANCHOR_ATTRIBUTE } from "./scrollToElementTop";
import { getTableWrapperStyles, SELECTION_HEADER_HIDDEN_LABEL_STYLES } from "./tableStyles";
import { type BaseRow, type SortColumn, DEFAULT_CURRENT_PAGE, MIN_PAGE_SIZE_OPTION } from "./tableUtils";
import { useHeightTransition } from "./useHeightTransition";
import { useTablePagination, useTablePaginationState } from "./useTablePagination";
import { useTableSelection } from "./useTableSelection";
import { useTableSorting } from "./useTableSorting";

export type TableColumn = {
  key: string;
  label: string;
  sortable?: boolean;
  width?: string;
  cell?: (rowData: any) => React.ReactNode;
  sticky?: boolean;
  sortValue?: (row: BaseRow) => string | number;
  fluid?: boolean;
};

export type TableRenderRowContext = {
  className?: string;
  getCellProps: (columnKey: string) => Record<string, any>;
};

export const CHECKBOX_COLUMN_KEY = "__checkbox__";

interface TableProps<T extends BaseRow> {
  data: T[];
  columns: TableColumn[];
  selectable?: boolean;
  height?: string;
  stickyHeader?: boolean;
  loading?: boolean;
  loadingText?: string;
  renderRow?: (rowData: T, context?: TableRenderRowContext) => React.ReactNode;
  renderDataCell?: (rowData: T, columnKey: string) => React.ReactNode;
  totalItems?: number;
  showItemCount?: boolean;
  paginationVariant?: "default" | "compact" | "compact-with-buttons";
  variant?: "default" | "full-width";
  css?: SystemStyleObject;
  pageSize?: number;
  className?: string;
  showPagination?: boolean;
  containerRef?: Ref<HTMLDivElement>;
  scrollContainerRef?: Ref<HTMLDivElement>;
  selectedRows?: T[];
  onRowSelected?: (rowData: T, checked: boolean) => void;
  onAllItemsSelected?: (checked: boolean, visibleRows: T[]) => void;
  restoreRowId?: string;
  onRowRestored?: () => void;
  onPageChange?: (page: number) => void;
  onPageSizeChange?: (pageSize: number) => void;
  onSortChange?: (sortColumn: SortColumn) => void;
  currentPage?: number;
  selectionHeader?: React.ReactNode;
}

type SelectionHeaderBox = { top: number; left: number; height: number };

const SELECTION_HEADER_Z_INDEX = 3;

const Table = <T extends BaseRow>({
  data,
  columns,
  selectable = false,
  height,
  stickyHeader,
  loading,
  loadingText,
  renderRow: customRenderRow,
  renderDataCell: customRenderDataCell,
  totalItems,
  showItemCount = true,
  paginationVariant = "default",
  variant = "default",
  css,
  pageSize: initialPageSize,
  className,
  showPagination = true,
  containerRef,
  scrollContainerRef,
  selectedRows: controlledSelectedRows,
  onRowSelected: controlledOnRowSelected,
  onAllItemsSelected: controlledOnAllItemsSelected,
  onPageChange: controlledOnPageChange,
  onPageSizeChange: controlledOnPageSizeChange,
  onSortChange,
  currentPage: controlledCurrentPage,
  restoreRowId,
  onRowRestored,
  selectionHeader
}: TableProps<T>) => {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const didScrollRestoreRef = useRef(false);
  const scrollToHeaderPendingRef = useRef(false);
  const isServerPaginated = controlledOnPageChange != null && totalItems != null;
  const [paginationResetKey, setPaginationResetKey] = useState(0);
  const previousControlledPageRef = useRef(controlledCurrentPage);
  const {
    currentPage: internalCurrentPage,
    setCurrentPage,
    pageSize,
    setPageSize
  } = useTablePaginationState(DEFAULT_CURRENT_PAGE, initialPageSize);
  const currentPage = controlledCurrentPage ?? internalCurrentPage;
  const { startRange, endRange } = useTablePagination(currentPage, pageSize);
  const customSortKeys = useMemo(
    () => new Set(columns.filter(column => column.sortValue != null).map(column => column.key)),
    [columns]
  );
  const getSortValue = useCallback(
    (row: T, key: string) => {
      const column = columns.find(item => item.key === key);
      if (column?.sortValue != null) return column.sortValue(row);
      return (row as Record<string, unknown>)[key];
    },
    [columns]
  );
  const { setSortColumn, sortedData } = useTableSorting(data, getSortValue, customSortKeys);
  const {
    selectedRows: internalSelectedRows,
    handleRowSelected: internalHandleRowSelected,
    onAllItemsSelected: internalOnAllItemsSelected
  } = useTableSelection(selectable, isServerPaginated ? data : sortedData);

  const selectedRows = controlledSelectedRows ?? internalSelectedRows;
  const handleRowSelected = controlledOnRowSelected ?? internalHandleRowSelected;

  const actualTotalItems = totalItems ?? data.length;
  const totalPages = Math.ceil(actualTotalItems / pageSize);

  useEffect(() => {
    if (controlledCurrentPage != null) {
      return;
    }
    if (currentPage > totalPages && totalPages > 0) {
      setCurrentPage(totalPages);
    }
  }, [controlledCurrentPage, currentPage, totalPages, setCurrentPage]);

  // WriTable keeps internal page state; remount when parent programmatically resets to page 1
  // (sort/filter) so the pager UI matches the controlled currentPage.
  useEffect(() => {
    if (!isServerPaginated || controlledCurrentPage == null) {
      previousControlledPageRef.current = controlledCurrentPage;
      return;
    }
    const previousPage = previousControlledPageRef.current;
    previousControlledPageRef.current = controlledCurrentPage;
    if (controlledCurrentPage === DEFAULT_CURRENT_PAGE && previousPage != null && previousPage > DEFAULT_CURRENT_PAGE) {
      setPaginationResetKey(key => key + 1);
    }
  }, [controlledCurrentPage, isServerPaginated]);

  const dataByPage = useMemo(
    () => (isServerPaginated ? data : sortedData.slice(startRange, endRange)),
    [data, endRange, isServerPaginated, sortedData, startRange]
  );

  const pageSelectedRows = useMemo(() => {
    const pageRowIds = new Set(dataByPage.map(({ id }) => id));
    return selectedRows.filter(({ id }) => pageRowIds.has(id));
  }, [dataByPage, selectedRows]);

  const handlePageChange = useCallback(
    (page: number) => {
      scrollToHeaderPendingRef.current = page !== currentPage;
      if (controlledOnPageChange != null) {
        controlledOnPageChange(page);
        return;
      }
      setCurrentPage(page);
    },
    [controlledOnPageChange, currentPage, setCurrentPage]
  );

  useHeightTransition(wrapperRef, dataByPage, height == null, findHorizontalScrollContainer);

  useLayoutEffect(() => {
    if (!scrollToHeaderPendingRef.current || loading === true) return;
    scrollToHeaderPendingRef.current = false;
    const wrapper = wrapperRef.current;
    if (wrapper == null) return;
    scrollToElementTop(wrapper.closest<HTMLElement>(`[${TABLE_SCROLL_ANCHOR_ATTRIBUTE}]`) ?? wrapper);
  }, [dataByPage, loading]);

  const handlePageSizeChange = useCallback(
    (nextPageSize: number) => {
      setPageSize(nextPageSize);
      if (isServerPaginated) {
        setCurrentPage(DEFAULT_CURRENT_PAGE);
        controlledOnPageChange?.(DEFAULT_CURRENT_PAGE);
        setPaginationResetKey(key => key + 1);
      }
      controlledOnPageSizeChange?.(nextPageSize);
    },
    [controlledOnPageChange, controlledOnPageSizeChange, isServerPaginated, setCurrentPage, setPageSize]
  );

  const handleSortColumn = useCallback(
    (sortColumn: SortColumn) => {
      setSortColumn(sortColumn);
      if (isServerPaginated) {
        setCurrentPage(DEFAULT_CURRENT_PAGE);
        controlledOnPageChange?.(DEFAULT_CURRENT_PAGE);
        setPaginationResetKey(key => key + 1);
      }
      onSortChange?.(sortColumn);
    },
    [controlledOnPageChange, isServerPaginated, onSortChange, setCurrentPage, setSortColumn]
  );

  useLayoutEffect(() => {
    if (restoreRowId == null || didScrollRestoreRef.current) return;
    const index = sortedData.findIndex(row => String(row.id) === restoreRowId);
    if (index < 0) return;

    const targetPage = Math.floor(index / pageSize) + 1;
    if (currentPage !== targetPage) {
      setCurrentPage(targetPage);
      return;
    }

    const row = wrapperRef.current?.querySelector(`[data-report-id="${restoreRowId}"]`);
    if (row == null) return;
    didScrollRestoreRef.current = true;
    row.scrollIntoView({ block: "center", behavior: "auto" });
    onRowRestored?.();
  }, [currentPage, onRowRestored, pageSize, restoreRowId, setCurrentPage, sortedData]);

  const assignRef = useCallback((ref: Ref<HTMLDivElement> | undefined, node: HTMLDivElement | null) => {
    if (ref == null) {
      return;
    }
    if (typeof ref === "function") {
      ref(node);
      return;
    }
    (ref as React.MutableRefObject<HTMLDivElement | null>).current = node;
  }, []);

  const setWrapperRef = useCallback(
    (node: HTMLDivElement | null) => {
      wrapperRef.current = node;
      assignRef(containerRef, node);
    },
    [assignRef, containerRef]
  );

  useLayoutEffect(() => {
    const root = wrapperRef.current;
    if (root == null || scrollContainerRef == null) {
      return;
    }

    const scrollNode = findHorizontalScrollContainer(root) as HTMLDivElement | null;
    assignRef(scrollContainerRef, scrollNode);
    return () => {
      assignRef(scrollContainerRef, null);
    };
  }, [assignRef, dataByPage.length, scrollContainerRef, selectable]);

  const resolvedColumns = useMemo<TableColumn[]>(
    () =>
      columns.map(column => {
        const withCell =
          column.cell == null && customRenderDataCell != null
            ? { ...column, cell: (rowData: T) => customRenderDataCell(rowData, column.key) }
            : column;
        return Object.fromEntries(
          Object.entries(withCell).filter(
            ([key]) => key !== "sortValue" && key !== "fluid" && !(key === "width" && column.fluid === true)
          )
        ) as TableColumn;
      }),
    [columns, customRenderDataCell]
  );

  const fluidColumnIndexes = useMemo(
    () => columns.flatMap((column, index) => (column.fluid === true ? [index + 1 + (selectable ? 1 : 0)] : [])),
    [columns, selectable]
  );

  const handleAllItemsSelected = useCallback(
    (checked: boolean) => {
      if (controlledOnAllItemsSelected != null) {
        controlledOnAllItemsSelected(checked, dataByPage);
      } else {
        internalOnAllItemsSelected(checked, dataByPage);
      }
    },
    [controlledOnAllItemsSelected, internalOnAllItemsSelected, dataByPage]
  );

  const showSelectionHeader = selectable && selectionHeader != null;
  const sortableColumns = useMemo(() => columns.filter(({ sortable }) => sortable === true), [columns]);
  const [selectionHeaderBox, setSelectionHeaderBox] = useState<SelectionHeaderBox | null>(null);
  useLayoutEffect(() => {
    const wrapper = wrapperRef.current;
    const headerRow = wrapper?.querySelector<HTMLElement>("table thead tr");
    const checkboxCell = headerRow?.querySelector<HTMLElement>("th");
    if (!showSelectionHeader || wrapper == null || headerRow == null || checkboxCell == null) return;

    const measure = () => {
      const wrapperRect = wrapper.getBoundingClientRect();
      const headerRect = headerRow.getBoundingClientRect();
      setSelectionHeaderBox({
        top: headerRect.top - wrapperRect.top,
        left: checkboxCell.getBoundingClientRect().right - wrapperRect.left,
        height: headerRect.height
      });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(wrapper);
    observer.observe(headerRow);
    return () => observer.disconnect();
  }, [paginationResetKey, showSelectionHeader]);

  const customRenderRowRef = useRef(customRenderRow);
  customRenderRowRef.current = customRenderRow;

  const finalRenderRow = useCallback((rowData: T, context?: TableRenderRowContext) => {
    const renderRow = customRenderRowRef.current;
    if (renderRow == null) {
      return null;
    }
    const enhancedContext: TableRenderRowContext | undefined =
      context != null
        ? {
            ...context,
            getCellProps: (columnKey: string) => {
              const cellProps = context.getCellProps(columnKey);
              return cellProps.width != null ? { ...cellProps, maxWidth: cellProps.width } : cellProps;
            }
          }
        : context;
    return renderRow(rowData, enhancedContext);
  }, []);

  const useCompactPagination = paginationVariant !== "default";
  const shouldShowPaginationControls = showPagination && actualTotalItems > MIN_PAGE_SIZE_OPTION;
  const shouldShowItemCountText = showItemCount && shouldShowPaginationControls && !useCompactPagination;
  const showLoadingAbovePagination = Boolean(loading && loadingText);
  const showInTablePagination = shouldShowPaginationControls && !useCompactPagination && !showLoadingAbovePagination;
  const showExternalPagination = shouldShowPaginationControls && (useCompactPagination || showLoadingAbovePagination);

  return (
    <Box
      ref={setWrapperRef}
      css={getTableWrapperStyles(
        selectable,
        dataByPage,
        actualTotalItems,
        showSelectionHeader ? { ...SELECTION_HEADER_HIDDEN_LABEL_STYLES, ...css } : css,
        fluidColumnIndexes
      )}
      className={className}
      {...(height != null ? { height } : {})}
    >
      <WriTable
        key={isServerPaginated ? `server-table-${paginationResetKey}` : undefined}
        columns={resolvedColumns}
        data={dataByPage}
        renderRow={
          customRenderRow != null
            ? (finalRenderRow as (rowData: BaseRow, context?: TableRenderRowContext) => React.ReactNode)
            : undefined
        }
        onSortColumn={handleSortColumn}
        onPageSizeChange={handlePageSizeChange}
        onPageChange={handlePageChange}
        pagination={
          showInTablePagination
            ? {
                totalItems: actualTotalItems,
                currentPage,
                pageSize,
                showItemCount,
                showItemCountText: true
              }
            : undefined
        }
        onAllItemsSelected={selectable ? handleAllItemsSelected : undefined}
        onRowSelected={selectable ? handleRowSelected : undefined}
        selectedRows={pageSelectedRows}
        selectable={selectable}
        variant={variant}
        stickyHeader={stickyHeader}
        loading={loading && !showLoadingAbovePagination}
      />
      {showSelectionHeader && selectionHeaderBox != null ? (
        <Flex
          position="absolute"
          zIndex={SELECTION_HEADER_Z_INDEX}
          top={`${selectionHeaderBox.top}px`}
          left={`${selectionHeaderBox.left}px`}
          right={0}
          height={`${selectionHeaderBox.height}px`}
          align="center"
          gap={3}
          paddingX={3}
          overflow="hidden"
          bg="neutral.200"
        >
          {selectionHeader}
          {sortableColumns.length > 0 ? (
            <TableSortMenu columns={sortableColumns} onSortColumn={handleSortColumn} />
          ) : null}
        </Flex>
      ) : null}
      {showLoadingAbovePagination && loadingText != null ? (
        <Box py={20}>
          <LoadingTable text={loadingText} />
        </Box>
      ) : null}
      {showExternalPagination ? (
        <PaginationTable
          pageSize={pageSize}
          currentPage={currentPage}
          totalItems={actualTotalItems}
          onPageSizeChange={handlePageSizeChange}
          onPageChange={handlePageChange}
          showItemCountText={shouldShowItemCountText || showLoadingAbovePagination}
          variant={useCompactPagination ? paginationVariant : "default"}
        />
      ) : null}
    </Box>
  );
};

export default Table;
