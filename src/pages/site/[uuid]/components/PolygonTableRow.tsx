import { Box, Flex, TableCell, TableRow, Text } from "@chakra-ui/react";
import { useT } from "@transifex/react";
import { Checkbox } from "@worldresources/wri-design-systems";
import { FC, memo, ReactNode, useCallback, useMemo } from "react";

import { restorationStrategyType, targetLandUseType } from "@/constants/polygons";
import { getEntityDetailPageLink } from "@/helpers/entity";
import { useTargetLandUseLabels } from "@/hooks/translation/useTargetLandUseLabels";
import { TreeDistributionType, useTreeDistributionOptions } from "@/hooks/translation/useTreeDistributionOptions";
import Button from "@/redesignComponents/actions/Buttons/Button/Button";
import FeedbackTag from "@/redesignComponents/actions/Tags/FeedbackTag/FeedbackTag";
import MappedTag, { MappedTagState } from "@/redesignComponents/actions/Tags/MappedTag/MappedTag";
import ValidationTag, { ValidationTagState } from "@/redesignComponents/actions/Tags/ValidationTag/ValidationTag";
import Tooltip from "@/redesignComponents/actions/Tooltip/Tooltip";
import { type TableRenderRowContext, CHECKBOX_COLUMN_KEY } from "@/redesignComponents/dataDisplay/Table/Table";
import {
  AgriculturalLandIcon,
  AgroforestryIcon,
  AssistedNaturalRegenIcon,
  CalendarIcon,
  DirectSeedingIcon,
  GrasslandIcon,
  MangroveIcon,
  NaturalForestIcon,
  OpenNaturalEcosystemIcon,
  PeatlandIcon,
  PlusIcon,
  SilvopastureIcon,
  TreePlantingIcon,
  UrbanForestIcon,
  WetlandIcon,
  WoodlotIcon
} from "@/redesignComponents/foundations/Icons";
import Link from "@/router/Link";
import { trackPolygonsIndexRowActionClicked } from "@/utils/analytics/polygonsIndexAnalytics";
import { formatNumberLocaleString } from "@/utils/dashboardUtils";

import { type SubmissionCycleOption, formatSubmissionCycleDisplay } from "./polygonFilter.constants";
import { openDisturbanceReportInNewTab } from "./polygonTable.constants";

export type PolygonTableRow = {
  id: string;
  polygonName: string;
  submission: MappedTagState;
  validation: ValidationTagState;
  restorationPractice: restorationStrategyType[];
  restorationPracticeSort: string;
  targetLandUse: targetLandUseType | null;
  targetLandUseSort: string;
  treeDistribution: TreeDistributionType[];
  treeDistributionSort: string;
  plantingDate: string;
  treesPlanted: number;
  area: number;
  submissionCycle: string[];
  submissionCycleSort: string;
  source: string;
  disturbanceReportUuid: string | null;
  entity?: PolygonTableRowEntity;
};

export type PolygonTableRowEntity = {
  siteUuid: string | null;
  siteName: string | null;
  projectUuid: string | null;
  projectName: string | null;
};

type SiteTypeConfig = { icon: ReactNode; label: string };

const TARGET_LAND_USE_ICONS: Record<targetLandUseType, ReactNode> = {
  agroforest: <AgroforestryIcon boxSize={3.5} />,
  "agricultural-land": <AgriculturalLandIcon boxSize={3.5} />,
  grassland: <GrasslandIcon boxSize={3.5} />,
  mangrove: <MangroveIcon boxSize={3.5} />,
  "open-natural-ecosystem": <OpenNaturalEcosystemIcon boxSize={3.5} />,
  "natural-forest": <NaturalForestIcon boxSize={3.5} />,
  peatland: <PeatlandIcon boxSize={3.5} />,
  "riparian-area-or-wetland": <WetlandIcon boxSize={3.5} />,
  silvopasture: <SilvopastureIcon boxSize={3.5} />,
  "urban-forest": <UrbanForestIcon boxSize={3.5} />,
  "woodlot-or-plantation": <WoodlotIcon boxSize={3.5} />
};

const SITE_RESTORATION_STRATEGY_MAP: Record<restorationStrategyType, ReactNode> = {
  "tree-planting": (
    <Tooltip content="Tree planting">
      <TreePlantingIcon boxSize={5} color="secondary.800" />
    </Tooltip>
  ),
  "sapling-planting": (
    <Tooltip content="Sapling planting">
      <TreePlantingIcon boxSize={5} color="secondary.800" />
    </Tooltip>
  ),
  "assisted-natural-regeneration": (
    <Tooltip content="Assisted natural regeneration (ANR)">
      <AssistedNaturalRegenIcon boxSize={5} color="secondary.800" />
    </Tooltip>
  ),
  "direct-seeding": (
    <Tooltip content="Direct seeding">
      <DirectSeedingIcon boxSize={5} color="secondary.800" />
    </Tooltip>
  )
};

const renderTargetLandUse = (
  targetLandUse: targetLandUseType | null,
  targetLandUseMap: Record<targetLandUseType, SiteTypeConfig>
) => {
  if (targetLandUse == null) {
    return <Text>—</Text>;
  }
  const config = targetLandUseMap[targetLandUse];
  return (
    <Flex className="items-center gap-2" color="neutral.800">
      {config.icon}
      <Text>{config.label}</Text>
    </Flex>
  );
};

const renderRestorationPractice = (restorationPractice: restorationStrategyType[]) => {
  if (restorationPractice.length === 0) {
    return <Text>—</Text>;
  }

  return (
    <Flex className="items-center gap-2">
      {restorationPractice.map((practice, index) => (
        <Flex key={`${practice}-${index}`} className="items-center gap-2">
          {SITE_RESTORATION_STRATEGY_MAP[practice]}
          {index < restorationPractice.length - 1 && <PlusIcon boxSize={2.5} color="secondary.800" />}
        </Flex>
      ))}
    </Flex>
  );
};

const renderTreeDistribution = (
  treeDistribution: TreeDistributionType[],
  labelByValue: Record<TreeDistributionType, string>
) => {
  if (treeDistribution.length === 0) {
    return <Text>—</Text>;
  }

  return <Text>{treeDistribution.map(value => labelByValue[value]).join(", ")}</Text>;
};

const renderEntityLink = (
  entityName: "projects" | "sites",
  uuid: string | null,
  name: string | null,
  onClick: () => void
) => {
  if (uuid == null || name == null) {
    return <Text>—</Text>;
  }

  return (
    <Link href={getEntityDetailPageLink(entityName, uuid)} className="block max-w-full truncate" onClick={onClick}>
      <Text
        as="span"
        textStyle="400-bold"
        className="text-theme-neutral-800 underline decoration-dotted underline-offset-4"
      >
        {name}
      </Text>
    </Link>
  );
};

const renderDisturbance = (disturbanceReportUuid: string | null, viewReportLabel: string) => {
  if (disturbanceReportUuid == null || disturbanceReportUuid === "") {
    return <Text>—</Text>;
  }

  return (
    <Button size="small" variant="secondary" onClick={() => openDisturbanceReportInNewTab(disturbanceReportUuid)}>
      {viewReportLabel}
    </Button>
  );
};

interface PolygonRowProps {
  row: PolygonTableRow;
  context?: TableRenderRowContext;
  isSelected: boolean;
  isHovered: boolean;
  onHover: (uuid: string) => void;
  onSelectChange: (row: PolygonTableRow, checked: boolean) => void;
  // Deleted-polygons audit view: no selection, no bulk actions, submission status is always "deleted".
  readOnly?: boolean;
}

const PolygonRowComponent: FC<PolygonRowProps> = ({
  row,
  context,
  isSelected,
  isHovered,
  onHover,
  onSelectChange,
  readOnly = false
}) => {
  const t = useT();
  const targetLandUseLabels = useTargetLandUseLabels();
  const treeDistributionOptions = useTreeDistributionOptions();
  const treeDistributionLabels = useMemo(
    (): Record<TreeDistributionType, string> =>
      Object.fromEntries(treeDistributionOptions.map(({ value, label }) => [value, label])) as Record<
        TreeDistributionType,
        string
      >,
    [treeDistributionOptions]
  );
  const targetLandUseMap = useMemo(
    (): Record<targetLandUseType, SiteTypeConfig> =>
      (Object.keys(TARGET_LAND_USE_ICONS) as targetLandUseType[]).reduce(
        (map, key) => ({
          ...map,
          [key]: { icon: TARGET_LAND_USE_ICONS[key], label: targetLandUseLabels[key] }
        }),
        {} as Record<targetLandUseType, SiteTypeConfig>
      ),
    [targetLandUseLabels]
  );

  const handleOnRowSelected = useCallback(
    ({ checked }: { checked?: boolean | "indeterminate" }) => {
      onSelectChange(row, Boolean(checked));
    },
    [row, onSelectChange]
  );

  const handleSiteLinkClick = useCallback(
    () => trackPolygonsIndexRowActionClicked({ actionType: "open_site", status: row.submission }),
    [row.submission]
  );
  const handleProjectLinkClick = useCallback(
    () => trackPolygonsIndexRowActionClicked({ actionType: "open_project", status: row.submission }),
    [row.submission]
  );

  const handleMouseEnter = useCallback(() => {
    onHover(row.id);
  }, [row.id, onHover]);

  return (
    <TableRow
      className={context?.className}
      aria-selected={isSelected}
      data-hovered={isHovered ? true : undefined}
      onMouseEnter={handleMouseEnter}
    >
      <TableCell {...context?.getCellProps(CHECKBOX_COLUMN_KEY)}>
        <Checkbox
          name={`checkbox-${row.id}`}
          aria-label={`Select polygon ${row.polygonName}`}
          onCheckedChange={handleOnRowSelected}
          checked={isSelected}
          disabled={readOnly}
        />
      </TableCell>
      <TableCell {...context?.getCellProps("polygonName")}>
        <Box>
          <Text textStyle="400-bold" color="neutral.800" className="truncate">
            {row.polygonName ?? "—"}
          </Text>
        </Box>
      </TableCell>
      <TableCell {...context?.getCellProps("submission")}>
        {row.submission != null ? <MappedTag state={readOnly ? "deleted" : row.submission} /> : <Text>—</Text>}
      </TableCell>
      <TableCell {...context?.getCellProps("validation")}>
        {row.validation != null ? <ValidationTag status={row.validation} /> : <Text>—</Text>}
      </TableCell>
      {row.entity != null && (
        <>
          <TableCell {...context?.getCellProps("siteName")}>
            {renderEntityLink("sites", row.entity.siteUuid, row.entity.siteName, handleSiteLinkClick)}
          </TableCell>
          <TableCell {...context?.getCellProps("projectName")}>
            {renderEntityLink("projects", row.entity.projectUuid, row.entity.projectName, handleProjectLinkClick)}
          </TableCell>
        </>
      )}
      <TableCell {...context?.getCellProps("restorationPracticeSort")}>
        <Flex className="items-center gap-2">{renderRestorationPractice(row.restorationPractice)}</Flex>
      </TableCell>
      <TableCell {...context?.getCellProps("targetLandUseSort")}>
        {renderTargetLandUse(row.targetLandUse, targetLandUseMap)}
      </TableCell>
      <TableCell {...context?.getCellProps("treeDistributionSort")}>
        {renderTreeDistribution(row.treeDistribution, treeDistributionLabels)}
      </TableCell>
      <TableCell {...context?.getCellProps("plantingDate")}>
        <FeedbackTag
          type="info-grey"
          className="w-fit"
          label={row.plantingDate != "-" ? row.plantingDate : "—"}
          icon={<CalendarIcon boxSize={2.5} />}
        />
      </TableCell>
      <TableCell {...context?.getCellProps("treesPlanted")}>
        {formatNumberLocaleString(row.treesPlanted) ?? "—"}
      </TableCell>
      <TableCell {...context?.getCellProps("area")}>{formatNumberLocaleString(row.area) ?? "—"}</TableCell>
      <TableCell {...context?.getCellProps("submissionCycleSort")}>
        <Text>{formatSubmissionCycleDisplay(row.submissionCycle as SubmissionCycleOption[])}</Text>
      </TableCell>
      <TableCell {...context?.getCellProps("source")}>
        <Text>{row.source === "uploaded" ? t("Uploaded") : row.source}</Text>
      </TableCell>
      <TableCell {...context?.getCellProps("disturbance")}>
        {renderDisturbance(row.disturbanceReportUuid, t("View Report"))}
      </TableCell>
    </TableRow>
  );
};

const polygonRowPropsAreEqual = (prev: PolygonRowProps, next: PolygonRowProps) =>
  prev.row === next.row &&
  prev.isSelected === next.isSelected &&
  prev.isHovered === next.isHovered &&
  prev.context === next.context &&
  prev.onHover === next.onHover &&
  prev.onSelectChange === next.onSelectChange &&
  prev.readOnly === next.readOnly;

export const PolygonRow = memo(PolygonRowComponent, polygonRowPropsAreEqual);

export default PolygonRow;
