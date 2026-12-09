import { Flex } from "@chakra-ui/react";
import { useT } from "@transifex/react";
import classNames from "classnames";
import type { FC } from "react";

import type { PolygonMetricTotals } from "@/pages/polygon-review/hooks/useProjectPolygonMetrics";
import MetricCard from "@/redesignComponents/dataDisplay/Metrics/MetricCard";
import { AreaHectaresIcon, TreeIcon } from "@/redesignComponents/foundations/Icons";

import SitePolygonIssuesPanel from "./SitePolygonIssuesPanel";

type SitePolygonMetricsSectionProps = {
  totalTreesPlanted: number;
  totalRestorationAreaHa: number;
  restorationAreaGoal: number | null;
  filteredTotals: PolygonMetricTotals | null | undefined;
  hasPolygonSelection: boolean;
  selectedTreesPlanted: number;
  selectedRestorationAreaRounded: number;
  polygonsWithOverlapCount: number;
  polygonsWithDisturbanceCount: number;
  onSelectOverlapPolygons: () => void;
  onSelectDisturbancePolygons: () => void;
};

const SitePolygonMetricsSection: FC<SitePolygonMetricsSectionProps> = ({
  totalTreesPlanted,
  totalRestorationAreaHa,
  restorationAreaGoal,
  filteredTotals,
  hasPolygonSelection,
  selectedTreesPlanted,
  selectedRestorationAreaRounded,
  polygonsWithOverlapCount,
  polygonsWithDisturbanceCount,
  onSelectOverlapPolygons,
  onSelectDisturbancePolygons
}) => {
  const t = useT();

  return (
    <Flex className="items-center justify-between gap-4 mobile:flex-col">
      <Flex className="items-center gap-4 mobile:w-full mobile:flex-col">
        <MetricCard
          color="secondary.600"
          icon={<TreeIcon />}
          variant="medium"
          title={t("Trees Planted")}
          progress={totalTreesPlanted}
          goal={0}
          filtered={filteredTotals === undefined ? undefined : filteredTotals?.treesPlanted ?? null}
          selection={hasPolygonSelection ? selectedTreesPlanted : undefined}
          tooltipContent={t("This is the sum of trees planted as reported in the polygon attributes")}
          className="min-w-[12.5rem] mobile:w-full mobile:min-w-full"
        />
        <MetricCard
          color="secondary.700"
          icon={<AreaHectaresIcon />}
          variant={"medium"}
          title={t("Restoration Area")}
          progress={totalRestorationAreaHa}
          goal={restorationAreaGoal ?? 0}
          progressSuffix="ha"
          goalSuffix="ha"
          widthProgressBar={undefined}
          filtered={filteredTotals === undefined ? undefined : filteredTotals?.restorationAreaHa ?? null}
          selection={hasPolygonSelection ? selectedRestorationAreaRounded : undefined}
          tooltipContent={t("This is the sum of hectares from the selected polygons")}
          className={classNames("mobile:w-full mobile:min-w-full", "min-w-[12.5rem]")}
        />
      </Flex>
      <SitePolygonIssuesPanel
        overlapCount={polygonsWithOverlapCount}
        disturbanceCount={polygonsWithDisturbanceCount}
        onSelectOverlapPolygons={onSelectOverlapPolygons}
        onSelectDisturbancePolygons={onSelectDisturbancePolygons}
      />
    </Flex>
  );
};

export default SitePolygonMetricsSection;
