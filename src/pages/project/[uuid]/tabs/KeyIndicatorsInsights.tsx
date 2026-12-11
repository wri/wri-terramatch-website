import { Box } from "@chakra-ui/react";
import { useT } from "@transifex/react";
import { FC, useMemo } from "react";

import { ContextCondition } from "@/context/ContextCondition";
import { ALL_TF, Framework } from "@/context/framework.provider";
import { ProjectFullDto } from "@/generated/v3/entityService/entityServiceSchemas";
import MetricCard from "@/redesignComponents/dataDisplay/Metrics/MetricCard";
import {
  AreaHectaresIcon,
  JobsIcon,
  RegenerationIcon,
  SeedlingsIcon,
  TreeIcon,
  TreePlantingIcon
} from "@/redesignComponents/foundations/Icons";

import MetricCardsRow, {
  METRIC_CARD_CLASS_NAME
} from "../../../../components/extensive/PageElements/MetricCardsRow/MetricCardsRow";
import { useKeyIndicatorsTooltipContent } from "./constants/keyIndicatorsTooltipContent";

interface KeyIndicatorsInsightsProps {
  project: ProjectFullDto;
}

const KeyIndicatorsInsightsTab: FC<KeyIndicatorsInsightsProps> = ({ project }) => {
  const treesFromReportsAnr = project.regeneratedTreesCount ?? 0;
  const isCombinedTreesGrowingCard = project.frameworkKey === Framework.PPC || project.frameworkKey === Framework.HBF;
  const firstCardTreesProgress = isCombinedTreesGrowingCard
    ? (project.treesPlantedCount ?? 0) + (project.seedsPlantedCount ?? 0) + treesFromReportsAnr
    : project.treesPlantedCount ?? 0;
  // Fundo Flora reports regenerating trees and nursery seedlings by species.
  const isFundoFlora = project.frameworkKey === Framework.FUNDO_FLORA;
  const treesRegeneratedProgress = isFundoFlora ? project.treesRegeneratingSpeciesCount : treesFromReportsAnr;
  const seedlingsGrownProgress = project.treesSeedlingsGrownCount;
  const treesGrownGoal = isFundoFlora ? project.treesPlantedGoal : project.treesGrownGoal ?? 0;
  const seedlingsGrownGoal = isFundoFlora ? project.treesSeedlingsGoal : project.seedsGrownGoal ?? 0;
  const jobsCreatedGoal = isFundoFlora ? project.fullTimeJobsGoal : project.jobsCreatedGoal ?? 0;
  const t = useT();
  const totalHectaresRestored = project.totalHectaresRestoredSum ?? 0;
  const totalHectaresRestoredGoal = project.totalHectaresRestoredGoal ?? 0;
  const hectaresTargetPercentage =
    totalHectaresRestoredGoal > 0 ? Math.round((totalHectaresRestored / totalHectaresRestoredGoal) * 100) : undefined;
  const framework = project?.frameworkKey;
  const keyIndicatorsTooltipContent = useKeyIndicatorsTooltipContent();

  const keyIndicatorsTooltipContentItem = useMemo(() => {
    return keyIndicatorsTooltipContent.find(content => content.frameworks.includes(project.frameworkKey!));
  }, [project.frameworkKey, keyIndicatorsTooltipContent]);

  const maxCardsInRow = 4;
  const ppcEstimatedTreesTooltip =
    framework === Framework.PPC &&
    keyIndicatorsTooltipContentItem &&
    "estimatedTreesRestored" in keyIndicatorsTooltipContentItem
      ? keyIndicatorsTooltipContentItem.estimatedTreesRestored
      : null;

  console.log(seedlingsGrownGoal);

  return (
    <MetricCardsRow>
      <MetricCard
        title={t(`${keyIndicatorsTooltipContentItem?.treesRestored.title}`)}
        progress={firstCardTreesProgress}
        goal={treesGrownGoal}
        variant="donutChart"
        icon={isCombinedTreesGrowingCard ? <TreeIcon /> : <TreePlantingIcon />}
        color="secondary.600"
        type="treesRestored"
        className={METRIC_CARD_CLASS_NAME(maxCardsInRow)}
        tooltipContent={
          <Box fontSize="14px" lineHeight="20px">
            <b>{t(`${keyIndicatorsTooltipContentItem?.treesRestored.title}`)}</b>
            <br />
            {t(`${keyIndicatorsTooltipContentItem?.treesRestored.content}`)}
          </Box>
        }
      />
      <ContextCondition frameworksHide={[Framework.PPC, Framework.HBF]}>
        <MetricCard
          title={t(`${keyIndicatorsTooltipContentItem?.treesRegenerated.title}`)}
          progress={treesRegeneratedProgress}
          goal={project.goalTreesRestoredAnr ?? 0}
          variant="donutChart"
          icon={<RegenerationIcon />}
          color="secondary.600"
          type="treesRegenerated"
          className={METRIC_CARD_CLASS_NAME(maxCardsInRow)}
          tooltipContent={
            <Box fontSize="14px" lineHeight="20px">
              <b>{t(`${keyIndicatorsTooltipContentItem?.treesRegenerated.title}`)}</b>
              <br />
              {t(`${keyIndicatorsTooltipContentItem?.treesRegenerated.content}`)}
            </Box>
          }
        />
        <MetricCard
          title={t(`${keyIndicatorsTooltipContentItem?.saplingsRestored.title}`)}
          progress={seedlingsGrownProgress}
          goal={seedlingsGrownGoal}
          variant={seedlingsGrownGoal > 0 ? "donutChart" : "large"}
          icon={<SeedlingsIcon />}
          color="secondary.600"
          type="saplingsRestored"
          className={METRIC_CARD_CLASS_NAME(maxCardsInRow)}
          tooltipContent={
            <Box fontSize="14px" lineHeight="20px">
              <b>{t(`${keyIndicatorsTooltipContentItem?.saplingsRestored.title}`)}</b>
              <br />
              {t(`${keyIndicatorsTooltipContentItem?.saplingsRestored.content}`)}
            </Box>
          }
        />
      </ContextCondition>
      {project.frameworkKey != null && ALL_TF.includes(project.frameworkKey as Framework) && (
        <MetricCard
          title={t(`${keyIndicatorsTooltipContentItem?.treesToBeRestored.title}`)}
          progress={project.treesToBeRestoredGoal ?? 0}
          goal={0}
          variant="large"
          icon={<TreeIcon />}
          color="secondary.600"
          type="treesToBeRestored"
          className={`${METRIC_CARD_CLASS_NAME(maxCardsInRow)} !h-auto`}
          tooltipContent={
            <Box fontSize="14px" lineHeight="20px">
              <b>{t(`${keyIndicatorsTooltipContentItem?.treesToBeRestored.title}`)}</b>
              <br />
              {t(`${keyIndicatorsTooltipContentItem?.treesToBeRestored.content}`)}
            </Box>
          }
        />
      )}
      <MetricCard
        title={t(`${keyIndicatorsTooltipContentItem?.hectaresRestored.title}`)}
        progress={totalHectaresRestored}
        goal={totalHectaresRestoredGoal}
        variant="donutChart"
        icon={<AreaHectaresIcon />}
        color="secondary.700"
        type="hectaresRestored"
        className={METRIC_CARD_CLASS_NAME(maxCardsInRow)}
        tooltipContent={
          <Box fontSize="14px" lineHeight="20px">
            <b>{t(`${keyIndicatorsTooltipContentItem?.hectaresRestored.title}`)}</b>
            <br />
            {t(`${keyIndicatorsTooltipContentItem?.hectaresRestored.content}`)}
            {hectaresTargetPercentage != null && (
              <>
                <br />
                {t("{percentage}% of target", { percentage: hectaresTargetPercentage })}
              </>
            )}
          </Box>
        }
      />
      {framework === Framework.PPC ? (
        <MetricCard
          title={t(`${keyIndicatorsTooltipContentItem?.jobsCreated.title}`)}
          progress={framework === Framework.PPC ? project.combinedWorkdayCount : project.totalJobsCreated}
          goal={project.jobsCreatedGoal ?? 0}
          variant="large"
          icon={<JobsIcon />}
          type="jobsCreated"
          className={`${METRIC_CARD_CLASS_NAME(maxCardsInRow)} !h-auto`}
          tooltipContent={
            <Box fontSize="14px" lineHeight="20px">
              <b>{t(`${keyIndicatorsTooltipContentItem?.jobsCreated.title}`)}</b>
              <br />
              {t(`${keyIndicatorsTooltipContentItem?.jobsCreated.content}`)}
            </Box>
          }
          frameworkKey={framework!}
        />
      ) : (
        <MetricCard
          title={t(`${keyIndicatorsTooltipContentItem?.jobsCreated.title}`)}
          progress={project.totalJobsCreated}
          goal={jobsCreatedGoal}
          variant="donutChart"
          icon={<JobsIcon />}
          type="jobsCreated"
          className={METRIC_CARD_CLASS_NAME(maxCardsInRow)}
          tooltipContent={
            <Box fontSize="14px" lineHeight="20px">
              <b>{t(`${keyIndicatorsTooltipContentItem?.jobsCreated.title}`)}</b>
              <br />
              {t(`${keyIndicatorsTooltipContentItem?.jobsCreated.content}`)}
            </Box>
          }
          frameworkKey={framework!}
        />
      )}
      {ppcEstimatedTreesTooltip != null && (
        <MetricCard
          title={t(`${ppcEstimatedTreesTooltip.title}`)}
          progress={Math.round(project.treesRestoredPpc ?? 0)}
          goal={0}
          variant="large"
          icon={<RegenerationIcon />}
          color="secondary.600"
          type="estimatedTreesRestored"
          className={`${METRIC_CARD_CLASS_NAME(maxCardsInRow)} !h-auto`}
          tooltipContent={
            <Box fontSize="14px" lineHeight="20px">
              <b>{t(`${ppcEstimatedTreesTooltip.title}`)}</b>
              <br />
              {t(`${ppcEstimatedTreesTooltip.content}`)}
            </Box>
          }
        />
      )}
    </MetricCardsRow>
  );
};

export default KeyIndicatorsInsightsTab;
