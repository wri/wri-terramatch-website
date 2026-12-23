import { Flex, Text } from "@chakra-ui/react";
import { useT } from "@transifex/react";
import { FC } from "react";

import { formatNumberLocaleString } from "@/utils/dashboardUtils";

import type { ApprovedProjectAreaStats } from "./approvePolygonAreaStats";

type AreaValueProps = {
  area: number;
  percentage: number;
};

const AreaValue: FC<AreaValueProps> = ({ area, percentage }) => (
  <>
    <b>{formatNumberLocaleString(area)}</b>
    {" ha ("}
    <b>{formatNumberLocaleString(percentage)}</b>
    {"%)"}
  </>
);

type ApprovedProjectAreaProps = {
  areaStats: ApprovedProjectAreaStats | null;
};

const ApprovedProjectArea: FC<ApprovedProjectAreaProps> = ({ areaStats }) => {
  const t = useT();

  return (
    <>
      <Text textStyle="400-bold" color="primary.900">
        {t("Approved project area")}
      </Text>
      <Flex flexDirection={"column"} gap={1} mt={2}>
        <Flex alignItems={"center"} gap={2}>
          <Text textStyle="300" color="neutral.700" lineHeight={"normal"}>
            {t("Current total:")}
          </Text>
          <Text textStyle="400" color="primary.900">
            {areaStats != null ? (
              <AreaValue area={areaStats.currentArea} percentage={areaStats.currentPercentage} />
            ) : (
              "—"
            )}
          </Text>
        </Flex>
        <Flex alignItems={"center"} gap={2}>
          <Text textStyle="300" color="neutral.700" lineHeight={"normal"}>
            {t("After approval:")}
          </Text>
          <Text textStyle="400" color="primary.900">
            {areaStats != null ? (
              <AreaValue area={areaStats.afterApprovalArea} percentage={areaStats.afterApprovalPercentage} />
            ) : (
              "—"
            )}
          </Text>
        </Flex>
      </Flex>
    </>
  );
};

export default ApprovedProjectArea;
