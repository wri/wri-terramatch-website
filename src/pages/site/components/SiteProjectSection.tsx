import { Box, TableCell, TableRow, Text } from "@chakra-ui/react";
import { useT } from "@transifex/react";
import classNames from "classnames";
import { type FC, memo, ReactNode, useCallback, useMemo, useState } from "react";

import AttentionBadge from "@/components/extensive/EntityIndex/AttentionBadge";
import DownloadActionCell from "@/components/extensive/EntityIndex/DownloadActionCell";
import { useEntityIndexAnalytics } from "@/components/extensive/EntityIndex/EntityIndexAnalytics.provider";
import EntityIndexMetricsAnalytics from "@/components/extensive/EntityIndex/EntityIndexMetricsAnalytics";
import EntityUpdateStatus from "@/components/extensive/EntityIndex/EntityUpdateStatus";
import IndexLoadingRow from "@/components/extensive/EntityIndex/IndexLoadingRow";
import { stopInteractiveClick, stopRowClick } from "@/components/extensive/EntityIndex/stopRowClick";
import { Framework, isTerrafund, toFramework } from "@/context/framework.provider";
import type { ProjectSitesMetaDto } from "@/generated/v3/entityService/entityServiceSchemas";
import { useGetEditEntityHandler } from "@/hooks/entity/useGetEditEntityHandler";
import { useDate } from "@/hooks/useDate";
import { useIndexAccordionOpen } from "@/hooks/useIndexAccordionOpen";
import { InfiniteScrollSentinel } from "@/hooks/useInfiniteScrollSentinel";
import { useIsMobile } from "@/hooks/useIsMobile";
import { useKeyIndicatorsTooltipContent } from "@/pages/project/[uuid]/tabs/constants/keyIndicatorsTooltipContent";
import FeedbackTag from "@/redesignComponents/actions/Tags/FeedbackTag/FeedbackTag";
import TagSubmission from "@/redesignComponents/actions/Tags/TagSubmission/TagSubmission";
import Accordion from "@/redesignComponents/containers/Accordion/Accordion";
import ListSectionHeader from "@/redesignComponents/containers/Accordion/ListSectionHeader";
import IndexMetricCardRow, {
  type IndexMetricCardItem
} from "@/redesignComponents/dataDisplay/Metrics/IndexMetricCardRow";
import ActionCell from "@/redesignComponents/dataDisplay/Table/components/ActionCell";
import Table, {
  type TableColumn,
  type TableRenderRowContext,
  CHECKBOX_COLUMN_KEY
} from "@/redesignComponents/dataDisplay/Table/Table";
import Checkbox from "@/redesignComponents/Forms/Actions/Checkbox/Checkbox";
import {
  AreaHectaresIcon,
  CalendarIcon,
  EditIcon,
  JobsIcon,
  RegenerationIcon,
  SeedlingsIcon,
  TreeIcon
} from "@/redesignComponents/foundations/Icons";
import Link from "@/router/Link";
import type { EntityIndexRowActionType } from "@/utils/analytics/entityIndexAnalytics";

import type { SiteIndexProject, SiteIndexSite } from "./siteIndex.types";
import { getSiteDetailUrl, isSiteApproved } from "./siteIndex.utils";
import { useSiteTableSelection } from "./SiteIndexSelection.provider";
import { isSiteEditable } from "./siteIndexSubmit";
import { downloadSites } from "./useSiteIndexBulkActions";
import { type SiteProjectFilters, useSiteProjectRows } from "./useSiteProjectRows";

const keyIndicatorTooltip = (title?: string, content?: string): ReactNode => {
  if (title == null || title === "" || content == null || content === "") return undefined;

  return (
    <Box>
      <Text textStyle="300-bold">{title}</Text>
      <Text textStyle="300">{content}</Text>
    </Box>
  );
};

type SiteProjectMetricsProps = {
  projectUuid: string;
  frameworkKey: Framework;
  metrics: SiteIndexProject["metrics"];
  /** Totals of the sites that match the filters (approved sites only, as the index has always shown). */
  filtered: { treesPlanted: number; hectaresRestored: number; workdays: number; treesRegenerated: number } | null;
  /** Totals of the selected approved sites, shown while some rows are selected. */
  selection: { treesPlanted: number; hectaresRestored: number; workdays: number; treesRegenerated: number } | null;
};

const SiteProjectMetrics: FC<SiteProjectMetricsProps> = ({
  projectUuid,
  frameworkKey,
  metrics,
  filtered,
  selection
}) => {
  const t = useT();
  const isHbf = frameworkKey === Framework.HBF;
  const isTerraFund = isTerrafund(frameworkKey);
  const primaryMetric = isHbf ? metrics.saplingsGrowing : isTerraFund ? metrics.treesPlanted : metrics.treesGrowing;
  const primaryMetricName = isHbf ? "saplings_growing" : isTerraFund ? "trees_planted" : "trees_growing";
  const primaryMetricIcon = isHbf ? <SeedlingsIcon /> : <TreeIcon />;
  const keyIndicatorsTooltipContent = useKeyIndicatorsTooltipContent();
  const keyIndicatorsTooltipContentItem = useMemo(
    () => keyIndicatorsTooltipContent.find(content => content.frameworks.includes(frameworkKey)),
    [frameworkKey, keyIndicatorsTooltipContent]
  );
  const primaryMetricTitle =
    keyIndicatorsTooltipContentItem?.treesRestored.title ??
    (isHbf ? "Saplings Growing" : isTerraFund ? "Trees Planted" : "Trees Growing");
  const areaTitle = keyIndicatorsTooltipContentItem?.hectaresRestored.title ?? t("Area restored (Ha)");
  const workdaysTitle = keyIndicatorsTooltipContentItem?.jobsCreated.title ?? t("Workdays");
  const progressBarCard = {
    progressSuffix: "",
    variant: "progressBar" as const,
    widthProgressBar: "5rem"
  };
  const cards: IndexMetricCardItem[] = [
    ...(primaryMetric == null
      ? []
      : [
          {
            ...progressBarCard,
            key: "primary",
            title: t(primaryMetricTitle),
            progress: primaryMetric.progress,
            goal: primaryMetric.goal,
            icon: primaryMetricIcon,
            color: "secondary.600",
            tooltipContent: keyIndicatorTooltip(
              keyIndicatorsTooltipContentItem?.treesRestored.title,
              keyIndicatorsTooltipContentItem?.treesRestored.content
            ),
            filtered: filtered?.treesPlanted,
            selection: selection?.treesPlanted,
            metricLabel: primaryMetricName
          }
        ]),
    ...(isTerraFund && metrics.treesRegenerated != null
      ? [
          {
            ...progressBarCard,
            key: "trees-regenerated",
            title: t(keyIndicatorsTooltipContentItem?.treesRegenerated.title ?? "Trees Regenerated"),
            progress: metrics.treesRegenerated.progress,
            goal: metrics.treesRegenerated.goal,
            hideGoal: metrics.treesRegenerated.goal <= 0,
            icon: <RegenerationIcon />,
            color: "secondary.600",
            tooltipContent: keyIndicatorTooltip(
              keyIndicatorsTooltipContentItem?.treesRegenerated.title ?? t("Trees Regenerated"),
              keyIndicatorsTooltipContentItem?.treesRegenerated.content
            ),
            filtered: filtered?.treesRegenerated,
            selection: selection?.treesRegenerated,
            metricLabel: "trees_regenerated"
          }
        ]
      : []),
    {
      ...progressBarCard,
      key: "area-restored",
      title: t(areaTitle),
      progress: metrics.areaRestored.progress,
      goal: metrics.areaRestored.goal,
      color: "secondary.700",
      icon: <AreaHectaresIcon />,
      tooltipContent: keyIndicatorTooltip(
        keyIndicatorsTooltipContentItem?.hectaresRestored.title,
        keyIndicatorsTooltipContentItem?.hectaresRestored.content
      ),
      filtered: filtered?.hectaresRestored,
      selection: selection?.hectaresRestored,
      metricLabel: "area_restored_ha"
    },
    ...(!isHbf && !isTerraFund && metrics.workdays != null
      ? [
          {
            ...progressBarCard,
            key: "workdays",
            title: t(workdaysTitle),
            progress: metrics.workdays.progress,
            goal: metrics.workdays.goal,
            hideGoal: metrics.workdays.goal <= 0,
            icon: <JobsIcon />,
            color: "primary.600",
            tooltipContent: keyIndicatorTooltip(
              keyIndicatorsTooltipContentItem?.jobsCreated.title,
              keyIndicatorsTooltipContentItem?.jobsCreated.content
            ),
            filtered: filtered?.workdays,
            selection: selection?.workdays,
            metricLabel: "workdays"
          }
        ]
      : [])
  ];

  return (
    <EntityIndexMetricsAnalytics
      projectUuid={projectUuid}
      frameworkKey={frameworkKey}
      metricScope={selection != null ? "selected" : filtered != null ? "filtered" : "total"}
    >
      <IndexMetricCardRow cards={cards} />
    </EntityIndexMetricsAnalytics>
  );
};

type SiteProjectRowProps = {
  site: SiteIndexSite;
  context?: TableRenderRowContext;
  embeddedInProject: boolean;
  isSelected: boolean;
  isMobile: boolean;
  onRowSelected: (site: SiteIndexSite, selected: boolean) => void;
};

const SiteProjectRow: FC<SiteProjectRowProps> = ({
  site,
  context,
  embeddedInProject,
  isSelected,
  isMobile,
  onRowSelected
}) => {
  const t = useT();
  const { format } = useDate();
  const analytics = useEntityIndexAnalytics();
  const { handleEdit, EditModals } = useGetEditEntityHandler({
    entityName: "sites",
    entityUUID: site.id,
    entityStatus: site.status ?? "draft",
    updateRequestStatus: site.updateRequestStatus,
    feedback: site.feedback,
    useInformationRequiredModal: true
  });

  const trackRowAction = (actionType: EntityIndexRowActionType) =>
    analytics?.trackRowActionClicked({ actionType, entityType: "site", entityId: site.id, status: site.status });

  return (
    <TableRow
      className={classNames(context?.className, "group", { "cursor-pointer": !isMobile })}
      aria-selected={isSelected}
      onClick={isMobile ? undefined : () => onRowSelected(site, !isSelected)}
    >
      {isMobile ? null : (
        <TableCell {...context?.getCellProps(CHECKBOX_COLUMN_KEY)} onClick={stopRowClick}>
          <Checkbox
            name={`site-${site.id}`}
            aria-label={t("Select {siteName}", { siteName: site.name })}
            checked={isSelected}
            onCheckedChange={({ checked }) => onRowSelected(site, checked === true)}
          />
        </TableCell>
      )}
      <TableCell {...context?.getCellProps("name")}>
        <Link
          href={getSiteDetailUrl(site.id, !embeddedInProject)}
          title={site.name}
          className="inline-block max-w-full truncate align-top"
          onClick={event => {
            stopRowClick(event);
            trackRowAction("open");
          }}
        >
          <Text
            as="span"
            textStyle="400-bold"
            className="text-theme-neutral-800 underline decoration-dotted underline-offset-4"
          >
            {site.name}
          </Text>
        </Link>
      </TableCell>
      <TableCell {...context?.getCellProps("status")}>
        <TagSubmission state={site.status} size="small" />
      </TableCell>
      <TableCell {...context?.getCellProps("update")}>
        <EntityUpdateStatus status={site.update === "complete" ? "approved" : site.update} />
      </TableCell>
      <TableCell {...context?.getCellProps("updatedAt")}>
        {site.updatedAt !== "" ? (
          <Box w="min-content">
            <FeedbackTag
              type="info-white"
              size="default"
              label={format(site.updatedAt)}
              icon={<CalendarIcon boxSize={2.5} />}
            />
          </Box>
        ) : (
          <Text textStyle="300" color="neutral.800">
            –
          </Text>
        )}
      </TableCell>
      <TableCell {...context?.getCellProps("createdAt")}>
        {site.createdAt !== "" ? (
          <Box w="min-content">
            <FeedbackTag
              type="info-grey"
              size="default"
              label={format(site.createdAt)}
              icon={<CalendarIcon boxSize={2.5} />}
            />
          </Box>
        ) : (
          <Text textStyle="300" color="neutral.800">
            –
          </Text>
        )}
      </TableCell>
      <TableCell {...context?.getCellProps("actions")} onClick={stopInteractiveClick}>
        {isMobile ? (
          <DownloadActionCell
            ariaLabel={t("Download {siteName}", { siteName: site.name })}
            onDownload={() => {
              trackRowAction("download");
              return downloadSites([site], t);
            }}
          />
        ) : (
          <>
            {EditModals}
            <Box className="flex justify-end pr-2">
              <ActionCell
                button={
                  isSiteEditable(site)
                    ? {
                        children: t("Edit"),
                        leftIcon: <EditIcon boxSize={2.5} />,
                        "aria-label": t("Edit {siteName}", { siteName: site.name }),
                        onClick: () => {
                          trackRowAction("edit");
                          handleEdit();
                        }
                      }
                    : undefined
                }
              />
            </Box>
          </>
        )}
      </TableCell>
    </TableRow>
  );
};

const SiteProjectTable: FC<{
  sites: SiteIndexSite[];
  embeddedInProject: boolean;
}> = ({ sites, embeddedInProject }) => {
  const t = useT();
  const isMobile = useIsMobile();
  const analytics = useEntityIndexAnalytics();
  const { selectedRows, isSiteSelected, handleRowSelected, handleAllItemsSelected } = useSiteTableSelection(sites);

  const columns = useMemo<TableColumn[]>(
    () => [
      { key: "name", label: t("Site Name"), sortable: true, fluid: true },
      { key: "status", label: t("Status"), sortable: true },
      { key: "update", label: t("Updates"), sortable: true },
      { key: "updatedAt", label: t("Latest Update"), sortable: true },
      { key: "createdAt", label: t("Date Created"), sortable: true },
      { key: "actions", label: "", ...(isMobile ? { width: "9rem" } : {}) }
    ],
    [isMobile, t]
  );

  const renderRow = useCallback(
    (site: SiteIndexSite, context?: TableRenderRowContext) => (
      <SiteProjectRow
        key={site.id}
        site={site}
        context={context}
        embeddedInProject={embeddedInProject}
        isSelected={isSiteSelected(site)}
        isMobile={isMobile}
        onRowSelected={handleRowSelected}
      />
    ),
    [embeddedInProject, handleRowSelected, isMobile, isSiteSelected]
  );

  return (
    <Table<SiteIndexSite>
      data={sites}
      css={{
        "& table tbody tr:hover": {
          borderBottomColor: "primary.700",
          borderBottomWidth: "0.0625rem"
        }
      }}
      columns={columns}
      selectable={!isMobile}
      pageSize={10}
      paginationVariant={isMobile ? "compact" : "default"}
      showPagination
      selectedRows={selectedRows}
      onRowSelected={handleRowSelected}
      onAllItemsSelected={handleAllItemsSelected}
      onSortChange={analytics?.trackSortApplied}
      renderRow={renderRow}
    />
  );
};

type SiteProjectBodyProps = {
  frameworkKey: Framework;
  meta: ProjectSitesMetaDto;
  sites: ReturnType<typeof useSiteProjectRows>;
  isFiltered: boolean;
  embeddedInProject: boolean;
};

/** Metrics and site table for one project. The data comes from the parent's rows hook. */
export const SiteProjectBody: FC<SiteProjectBodyProps> = ({
  frameworkKey,
  meta,
  sites,
  isFiltered,
  embeddedInProject
}) => {
  const t = useT();
  const isMobile = useIsMobile();
  const { selectedRows } = useSiteTableSelection(sites.rows);
  const selectedApproved = selectedRows.filter(isSiteApproved);
  const filtered = isFiltered
    ? {
        treesPlanted: meta.treesPlantedMatching,
        hectaresRestored: meta.hectaresRestoredMatching,
        workdays: meta.workdaysMatching,
        treesRegenerated: meta.treesRestoredPpcMatching
      }
    : null;
  const selection =
    selectedRows.length > 0
      ? {
          treesPlanted: selectedApproved.reduce((total, site) => total + site.treesPlantedCount, 0),
          hectaresRestored: selectedApproved.reduce((total, site) => total + site.totalHectaresRestoredSum, 0),
          workdays: selectedApproved.reduce((total, site) => total + site.combinedWorkdayCount, 0),
          treesRegenerated: selectedApproved.reduce((total, site) => total + site.treesRestoredPpc, 0)
        }
      : null;

  return (
    <Box className="bg-theme-neutral-100 p-4" minW={0} data-table-scroll-anchor>
      {!sites.loaded || !sites.metricsLoaded ? (
        <IndexLoadingRow label={t("Loading sites...")} minHeight="10rem" />
      ) : (
        <>
          {isMobile ? null : (
            <SiteProjectMetrics
              projectUuid={meta.uuid}
              frameworkKey={frameworkKey}
              metrics={sites.metrics}
              filtered={filtered}
              selection={selection}
            />
          )}
          <SiteProjectTable sites={sites.rows} embeddedInProject={embeddedInProject} />
          <InfiniteScrollSentinel
            hasMore={sites.hasMore}
            loading={!sites.loaded}
            loadingMore={sites.loadingMore}
            label={t("Loading sites...")}
            resetKey={sites.rows.length}
            onLoadMore={sites.loadMore}
          />
        </>
      )}
    </Box>
  );
};

interface SiteProjectSectionProps {
  meta: ProjectSitesMetaDto;
  filters: SiteProjectFilters;
  isFiltered: boolean;
  defaultOpen?: boolean;
  openResetKey?: string;
}

/**
 * One project in the sites index. Its sites load the first time the section opens, the same way the reports
 * index loads each project's reports.
 */
const SiteProjectSection: FC<SiteProjectSectionProps> = ({
  meta,
  filters,
  isFiltered,
  defaultOpen = false,
  openResetKey
}) => {
  const t = useT();
  const analytics = useEntityIndexAnalytics();
  const [open, setOpen] = useIndexAccordionOpen({ defaultOpen, resetKey: openResetKey });
  const [loadRequested, setLoadRequested] = useState(defaultOpen);
  const handleOpenChange = useCallback(
    (nextOpen: boolean) => {
      if (nextOpen) {
        setLoadRequested(true);
        analytics?.trackAccordionExpanded(meta.uuid);
      }
      setOpen(nextOpen);
    },
    [analytics, meta.uuid, setOpen]
  );

  const sites = useSiteProjectRows(meta, filters, loadRequested);
  const frameworkKey = toFramework(meta.frameworkKey);

  return (
    <Accordion
      variant="tertiary"
      open={open}
      onOpenChange={handleOpenChange}
      isScrollable={false}
      className="w-full overflow-hidden rounded bg-theme-neutral-100"
      classNameHeader="!mb-0"
      header={
        <ListSectionHeader
          level="top-level"
          title={meta.name ?? t("Project")}
          open={open}
          titleHref={`/project/${meta.uuid}`}
          caption={meta.organisationName ?? ""}
          statusLabels={<AttentionBadge count={meta.sitesRequiringAttention} />}
        />
      }
    >
      {open ? (
        <SiteProjectBody
          frameworkKey={frameworkKey}
          meta={meta}
          sites={sites}
          isFiltered={isFiltered}
          embeddedInProject={false}
        />
      ) : null}
    </Accordion>
  );
};

export default memo(SiteProjectSection);
