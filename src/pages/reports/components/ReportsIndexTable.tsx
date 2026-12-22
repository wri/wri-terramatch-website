import { Box, TableCell as ChakraTableCell, TableRow, Text } from "@chakra-ui/react";
import { useT } from "@transifex/react";
import classNames from "classnames";
import { FC, useCallback, useMemo } from "react";

import DownloadActionCell from "@/components/extensive/EntityIndex/DownloadActionCell";
import EntityUpdateStatus from "@/components/extensive/EntityIndex/EntityUpdateStatus";
import { stopInteractiveClick, stopRowClick } from "@/components/extensive/EntityIndex/stopRowClick";
import { useDate } from "@/hooks/useDate";
import { useIsMobile } from "@/hooks/useIsMobile";
import { useReportsIndexAnalytics } from "@/hooks/useReportsIndexAnalytics";
import Button from "@/redesignComponents/actions/Buttons/Button/Button";
import ActionStatusTag from "@/redesignComponents/actions/Tags/ActionStatusTag/ActionStatusTag";
import TagSubmission from "@/redesignComponents/actions/Tags/TagSubmission/TagSubmission";
import TitleCell from "@/redesignComponents/dataDisplay/Table/components/TitleCell";
import Table, {
  CHECKBOX_COLUMN_KEY,
  TableColumn,
  TableRenderRowContext
} from "@/redesignComponents/dataDisplay/Table/Table";
import Checkbox from "@/redesignComponents/Forms/Actions/Checkbox/Checkbox";
import { CalendarIcon } from "@/redesignComponents/foundations/Icons";

import { ReportsIndexReport } from "../reportIndex.types";
import {
  getReportStatusSortValue,
  getReportTypeSortValue,
  getReportViewHref,
  rememberReportsIndexPosition
} from "../reportIndex.utils";
import { useReportProfileOrigin } from "../ReportProfileOrigin.provider";
import { useReportTableSelection } from "../ReportsSelection.provider";
import { downloadReports } from "../useReportsBulkActions";
import ReportsIndexEditButton from "./ReportsIndexEditButton";

const ReportsIndexTable: FC<{
  reports: ReportsIndexReport[];
  indexHref?: string;
  restoreRowId?: string;
  onRowRestored?: () => void;
}> = ({ reports, indexHref, restoreRowId, onRowRestored }) => {
  const t = useT();
  const { format } = useDate();
  const profileOrigin = useReportProfileOrigin();
  const isMobile = useIsMobile();
  const { selectedRows, isReportSelected, handleRowSelected, handleAllItemsSelected } =
    useReportTableSelection(reports);
  const { trackSortApplied, trackRowActionClicked } = useReportsIndexAnalytics();

  const typeLabels = useMemo(
    () => ({
      "project-report": t("Project Report"),
      "site-report": t("Site Report"),
      "nursery-report": t("Nursery Report")
    }),
    [t]
  );

  const columns = useMemo<TableColumn[]>(
    () => [
      {
        key: "name",
        label: t("Report Name"),
        fluid: true
      },
      {
        key: "type",
        label: t("Report Type"),
        sortable: true,
        sortValue: row => getReportTypeSortValue((row as ReportsIndexReport).type),
        width: "fit-content"
      },
      {
        key: "status",
        label: t("Status"),
        sortable: true,
        sortValue: row => getReportStatusSortValue((row as ReportsIndexReport).status),
        width: "12.5rem"
      },
      {
        key: "updateRequestStatus",
        label: t("Updates"),
        sortable: true,
        width: "15.625rem"
      },
      {
        key: "updatedAt",
        label: t("Latest Update"),
        sortable: true,
        width: "11rem"
      },
      {
        key: "actions",
        label: "",
        width: isMobile ? "9rem" : "4.6875rem"
      }
    ],
    [isMobile, t]
  );

  const renderRow = useCallback(
    (report: ReportsIndexReport, context?: TableRenderRowContext) => {
      const isSelected = isReportSelected(report);

      return (
        <TableRow
          className={classNames("group", context?.className, { "cursor-pointer": !isMobile })}
          aria-selected={isSelected}
          onClick={isMobile ? undefined : () => handleRowSelected(report, !isSelected)}
          data-report-id={report.id}
          style={{ scrollMarginTop: "7rem" }}
        >
          {isMobile ? null : (
            <ChakraTableCell {...context?.getCellProps(CHECKBOX_COLUMN_KEY)} onClick={stopRowClick}>
              <Checkbox
                name={`report-${report.id}`}
                aria-label={t("Select {report}", { report: report.name ?? typeLabels[report.type] })}
                checked={isSelected}
                onCheckedChange={({ checked }) => handleRowSelected(report, checked === true)}
              />
            </ChakraTableCell>
          )}
          <ChakraTableCell {...context?.getCellProps("name")}>
            <TitleCell
              label={report.name ?? typeLabels[report.type]}
              link={getReportViewHref(report, indexHref, profileOrigin)}
              linkTarget="_self"
              showChevron={false}
              onClick={event => {
                stopRowClick(event);
                rememberReportsIndexPosition(indexHref, report.id, report.projectUuid);
              }}
            />
          </ChakraTableCell>
          <ChakraTableCell {...context?.getCellProps("type")}>
            <Text color="neutral.800" textStyle="400">
              {typeLabels[report.type]}
            </Text>
          </ChakraTableCell>
          <ChakraTableCell {...context?.getCellProps("status")}>
            {report.nothingToReport ? (
              <TagSubmission state="nothing-reported" size="small" />
            ) : (
              <TagSubmission state={report.status} size="small" />
            )}
          </ChakraTableCell>
          <ChakraTableCell {...context?.getCellProps("updateRequestStatus")}>
            <EntityUpdateStatus status={report.nothingToReport ? null : report.updateRequestStatus} />
          </ChakraTableCell>
          <ChakraTableCell {...context?.getCellProps("updatedAt")}>
            {report.status === "due" ? (
              "—"
            ) : (
              <ActionStatusTag
                state="neutral-light"
                label={format(report.updatedAt)}
                icon={<CalendarIcon boxSize="0.625rem" />}
                size="small"
                className="rounded bg-theme-neutral-200"
              />
            )}
          </ChakraTableCell>
          <ChakraTableCell {...context?.getCellProps("actions")} onClick={stopInteractiveClick}>
            {isMobile ? (
              <DownloadActionCell
                onDownload={() => {
                  trackRowActionClicked({
                    actionType: "download",
                    entityType: report.type,
                    entityId: report.id,
                    status: report.status
                  });
                  return downloadReports([report], t);
                }}
              />
            ) : (
              <ReportsIndexEditButton report={report} indexHref={indexHref} />
            )}
          </ChakraTableCell>
        </TableRow>
      );
    },
    [
      format,
      handleRowSelected,
      indexHref,
      isMobile,
      isReportSelected,
      profileOrigin,
      t,
      trackRowActionClicked,
      typeLabels
    ]
  );

  if (reports.length === 0) {
    return (
      <div className="flex min-h-[7.5rem] items-center justify-center">
        <Button variant="borderless" disabled>
          {t("No reports are available for this reporting period.")}
        </Button>
      </div>
    );
  }

  return (
    <Box className="mobile:!w-full mobile:overflow-auto">
      <Table<ReportsIndexReport>
        data={reports}
        columns={columns}
        selectable={!isMobile}
        selectedRows={selectedRows}
        onRowSelected={handleRowSelected}
        onAllItemsSelected={handleAllItemsSelected}
        onSortChange={trackSortApplied}
        renderRow={renderRow}
        pageSize={10}
        paginationVariant={isMobile ? "compact" : "default"}
        totalItems={reports.length}
        restoreRowId={restoreRowId}
        onRowRestored={onRowRestored}
        className="overflow-hidden rounded"
      />
    </Box>
  );
};

export default ReportsIndexTable;
