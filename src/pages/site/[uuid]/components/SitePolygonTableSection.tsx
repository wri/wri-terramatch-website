import { type SystemStyleObject, Box } from "@chakra-ui/react";
import { noop } from "lodash";
import type { FC, ReactNode, RefObject } from "react";
import { useMemo } from "react";

import { usePolygonTableLockLabel } from "@/context/polygonActionLock.store";
import Table, { type TableColumn } from "@/redesignComponents/dataDisplay/Table/Table";
import type { SortColumn } from "@/redesignComponents/dataDisplay/Table/tableUtils";

import { PolygonTableInteractionActionsProvider } from "./polygonTableInteractionContext";
import type { PolygonTableRow } from "./PolygonTableRow";
import { renderPolygonTableRow } from "./PolygonTableRowConnected";

type SitePolygonTableSectionProps = {
  tableContainerRef: RefObject<HTMLDivElement | null>;
  tableScrollContainerRef?: RefObject<HTMLDivElement | null>;
  tableStyles?: SystemStyleObject;
  isSitePolygonsLoading: boolean;
  polygonRows: PolygonTableRow[];
  columns: TableColumn[];
  selectedRows: PolygonTableRow[];
  loadingLabel: string;
  onAllItemsSelected: (checked: boolean, visibleRows: PolygonTableRow[]) => void;
  onClearHover: () => void;
  onRowSelected: (row: PolygonTableRow, selected: boolean) => void;
  readOnly?: boolean;
  totalItems: number;
  currentPage: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
  onSortChange: (sortColumn: SortColumn) => void;
  selectionHeader?: ReactNode;
};

const SitePolygonTableSection: FC<SitePolygonTableSectionProps> = ({
  tableContainerRef,
  tableScrollContainerRef,
  tableStyles,
  isSitePolygonsLoading,
  polygonRows,
  columns,
  selectedRows,
  loadingLabel,
  onAllItemsSelected,
  onClearHover,
  onRowSelected,
  readOnly = false,
  totalItems,
  currentPage,
  pageSize,
  onPageChange,
  onPageSizeChange,
  onSortChange,
  selectionHeader
}) => {
  const renderRow = useMemo(() => renderPolygonTableRow(readOnly), [readOnly]);
  const isLocked = usePolygonTableLockLabel() != null;
  const handleAllItemsSelected = readOnly || isLocked ? noop : onAllItemsSelected;
  const handleRowSelected = readOnly ? () => undefined : onRowSelected;
  const resolvedTableStyles = isSitePolygonsLoading
    ? {
        ...tableStyles,
        "& > div > div": {
          overflowX: "hidden",
          overflowY: "hidden"
        }
      }
    : tableStyles;

  return (
    <PolygonTableInteractionActionsProvider onSelectChange={handleRowSelected}>
      <Box
        onMouseLeave={onClearHover}
        position="relative"
        width="100%"
        maxWidth="100%"
        minWidth={0}
        pointerEvents={isLocked ? "none" : undefined}
        aria-busy={isLocked}
      >
        <Table<PolygonTableRow>
          css={resolvedTableStyles}
          containerRef={tableContainerRef}
          scrollContainerRef={tableScrollContainerRef}
          data={isSitePolygonsLoading ? [] : polygonRows}
          columns={columns}
          showPagination
          pageSize={pageSize}
          totalItems={totalItems}
          currentPage={currentPage}
          onPageChange={isLocked ? noop : onPageChange}
          onPageSizeChange={isLocked ? noop : onPageSizeChange}
          onSortChange={isLocked ? noop : onSortChange}
          selectable
          selectedRows={selectedRows}
          onAllItemsSelected={handleAllItemsSelected}
          renderRow={renderRow}
          loading={isSitePolygonsLoading}
          loadingText={loadingLabel}
          selectionHeader={selectionHeader}
        />
      </Box>
    </PolygonTableInteractionActionsProvider>
  );
};

export default SitePolygonTableSection;
