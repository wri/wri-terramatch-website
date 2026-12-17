import { Card, Divider, Stack, SxProps, Theme, Typography } from "@mui/material";
import { FC } from "react";
import { Labeled, NumberField } from "react-admin";

import { SUMMARY_ANR_ROLLUP_HIDE } from "@/constants/summaryRollupVisibility";
import { ContextCondition } from "@/context/ContextCondition";
import { Framework } from "@/context/framework.provider";

const HighLevelMetics: FC = () => {
  const inlineLabelSx: SxProps<Theme> = {
    flexDirection: "row",
    justifyContent: "space-between"
  };

  return (
    <Card sx={{ padding: 3.75 }}>
      <Typography
        variant="h5"
        sx={{
          marginBottom: 2
        }}
      >
        High Level Metrics
      </Typography>

      <Divider sx={{ marginBottom: 2 }} />

      <Stack
        sx={{
          gap: 3
        }}
      >
        <ContextCondition frameworksShow={[Framework.TF_NON_PROFITS]}>
          <Labeled label="Jobs Created" sx={inlineLabelSx}>
            <NumberField source="totalJobsCreated" emptyText="0" />
          </Labeled>
        </ContextCondition>
        <ContextCondition frameworksShow={[Framework.PPC]}>
          <Labeled label="Workdays Created (Old Calculation)" sx={inlineLabelSx}>
            <NumberField source="selfReportedWorkdayCount" emptyText="0" />
          </Labeled>
          <Labeled label="Workdays Created (New Calculation)" sx={inlineLabelSx}>
            <NumberField source="workdayCount" emptyText="0" />
          </Labeled>
          <Labeled label="Workdays Created (Combined - PD View)" sx={inlineLabelSx}>
            <NumberField source="combinedWorkdayCount" emptyText="0" />
          </Labeled>
        </ContextCondition>
        <Labeled label="Trees Planted" sx={inlineLabelSx}>
          <NumberField source="treesPlantedCount" emptyText="0" />
        </Labeled>
        <ContextCondition frameworksHide={SUMMARY_ANR_ROLLUP_HIDE}>
          <Labeled label="Tree Regenerating" sx={inlineLabelSx}>
            <NumberField source="treesRegeneratingSpeciesCount" emptyText="0" />
          </Labeled>
        </ContextCondition>
        <ContextCondition frameworksShow={[Framework.PPC]}>
          <Labeled label="Seeds Planted" sx={inlineLabelSx}>
            <NumberField source="seedsPlantedCount" emptyText="0" />
          </Labeled>
        </ContextCondition>
        <Labeled label="Hectares Under Restoration" sx={inlineLabelSx}>
          <NumberField source="totalHectaresRestoredSum" emptyText="0" />
        </Labeled>
        <ContextCondition frameworksShow={[Framework.PPC]}>
          <Labeled label="Estimated Trees Restored" sx={inlineLabelSx}>
            <NumberField
              source="treesRestoredPpc"
              emptyText="0"
              options={{ minimumFractionDigits: 0, maximumFractionDigits: 0 }}
            />
          </Labeled>
        </ContextCondition>
        <ContextCondition frameworksShow={[Framework.PPC]}>
          <Labeled label="Estimate Number of Trees Restored via ANR" sx={inlineLabelSx}>
            <NumberField source="regeneratedTreesCount" emptyText="0" />
          </Labeled>
        </ContextCondition>
      </Stack>
    </Card>
  );
};

export default HighLevelMetics;
