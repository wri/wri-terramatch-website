import { Box, Card, Stack, SxProps, Theme, Typography } from "@mui/material";
import { FC } from "react";
import { Labeled, NumberField, useShowContext } from "react-admin";

import Text from "@/components/elements/Text/Text";
import Icon, { IconNames } from "@/components/extensive/Icon/Icon";
import { SUMMARY_ANR_ROLLUP_HIDE } from "@/constants/summaryRollupVisibility";
import { ContextCondition } from "@/context/ContextCondition";
import { Framework } from "@/context/framework.provider";

const HighLevelMetrics: FC = () => {
  const inlineLabelSx: SxProps<Theme> = {
    flexDirection: "row",
    justifyContent: "space-between"
  };

  const { record } = useShowContext();

  return (
    <Card className="!shadow-none">
      <Box
        sx={{
          paddingX: 3.75,
          paddingY: 2
        }}
      >
        <Stack
          sx={{
            gap: 3
          }}
        >
          <Text variant="text-16-semibold" className="text-darkCustom">
            High Level Metrics
          </Text>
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
          <div className="hidden">
            <Labeled label="Total Number Of Trees Planted" sx={inlineLabelSx} className="label-field-aside">
              <NumberField source="treesPlantedCount" emptyText="0" />
            </Labeled>
          </div>
          <ContextCondition frameworksShow={[Framework.PPC]}>
            <Labeled label="Total Number Of Seeds Planted" sx={inlineLabelSx} className="label-field-aside">
              <NumberField source="seedsPlantedCount" emptyText="0" />
            </Labeled>
          </ContextCondition>
          <ContextCondition frameworksShow={[Framework.PPC]}>
            <Labeled label="Estimate Number of Trees Restored via ANR" sx={inlineLabelSx} className="label-field-aside">
              <NumberField source="regeneratedTreesCount" emptyText="0" />
            </Labeled>
          </ContextCondition>
          <>
            <Labeled
              label={
                <span className="flex items-center gap-2">
                  Hectares Under Restoration{" "}
                  {record?.totalHectaresRestoredSum == record?.hectaresToRestoreGoal ? (
                    ""
                  ) : (
                    <Icon name={IconNames.WARNING_TRIANGLE} />
                  )}
                </span>
              }
            >
              <Stack
                direction="row"
                spacing={6}
                sx={{
                  alignItems: "center"
                }}
              >
                <Box>
                  <Typography
                    variant="body2"
                    sx={{
                      color: "text.secondary"
                    }}
                  >
                    Target
                  </Typography>
                  <NumberField source="hectaresToRestoreGoal" emptyText="0" />
                </Box>
                <Box>
                  <Typography
                    variant="body2"
                    sx={{
                      color: "text.secondary"
                    }}
                  >
                    Polygons
                  </Typography>
                  <NumberField
                    source="hectaresRestoredPolygonsCount"
                    emptyText="0"
                    color={record?.totalHectaresRestoredSum == record?.hectaresToRestoreGoal ? "" : "red"}
                  />
                </Box>
              </Stack>
            </Labeled>

            <Labeled
              label={
                <span className="flex items-center gap-2">
                  Total Number of Trees Planted{" "}
                  {record?.treesPlantedCount == record?.treesPlantedPolygonsCount ? (
                    ""
                  ) : (
                    <Icon name={IconNames.WARNING_TRIANGLE} />
                  )}
                </span>
              }
            >
              <Stack
                direction="row"
                spacing={6}
                sx={{
                  alignItems: "center"
                }}
              >
                <Box>
                  <Typography
                    variant="body2"
                    sx={{
                      color: "text.secondary"
                    }}
                  >
                    Reports
                  </Typography>
                  <NumberField source="treesPlantedCount" emptyText="0" />
                </Box>
                <Box>
                  <Typography
                    variant="body2"
                    sx={{
                      color: "text.secondary"
                    }}
                  >
                    Polygons
                  </Typography>
                  <NumberField
                    source="treesPlantedPolygonsCount"
                    emptyText="0"
                    color={record?.treesPlantedCount == record?.treesPlantedPolygonsCount ? "" : "red"}
                  />
                </Box>
              </Stack>
            </Labeled>
            <ContextCondition frameworksHide={SUMMARY_ANR_ROLLUP_HIDE}>
              <Labeled label="Total Number of Trees Regenerating">
                <Stack
                  direction="row"
                  spacing={6}
                  sx={{
                    alignItems: "center"
                  }}
                >
                  <Box>
                    <Typography
                      variant="body2"
                      sx={{
                        color: "text.secondary"
                      }}
                    >
                      Reports
                    </Typography>
                    <NumberField source="regeneratedTreesCount" emptyText="0" />
                  </Box>
                </Stack>
              </Labeled>
            </ContextCondition>
          </>
          <div className="hidden">
            <ContextCondition frameworksShow={[Framework.TF_NON_PROFITS]}>
              <Labeled label="Hectares Restored Goal" sx={inlineLabelSx} className="label-field-aside">
                <NumberField source="hectaresToRestoreGoal" emptyText="0" />
              </Labeled>
            </ContextCondition>

            <Labeled label="Hectares Under Restoration" sx={inlineLabelSx} className="label-field-aside">
              <NumberField source="totalHectaresRestoredSum" emptyText="0" />
            </Labeled>
          </div>
        </Stack>
      </Box>
    </Card>
  );
};

export default HighLevelMetrics;
