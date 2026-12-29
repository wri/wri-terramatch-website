import { Flex, Text } from "@chakra-ui/react";
import { useT } from "@transifex/react";
import { FC } from "react";

import ProgressBar from "@/redesignComponents/dataDisplay/Metrics/ProgressBar";
import EllipsisDivider from "@/redesignComponents/miscellaneous/Dividers/EllipsisDivider";
import { UserTaskProgress } from "@/utils/userTasks";

import { getReportStatusLabels } from "../taskLabels";

type TaskProgressProps = {
  progress: UserTaskProgress;
  isPending: boolean;
};

const TaskProgress: FC<TaskProgressProps> = ({ progress: { state, done, total, statusCounts }, isPending }) => {
  const t = useT();
  const statusLabels = getReportStatusLabels(t);

  return (
    <Flex alignItems="center" flexWrap="wrap" columnGap={2} rowGap={1}>
      <ProgressBar
        progress={total === 0 ? 0 : (done / total) * 100}
        className="!h-2 !w-[6.25rem] shrink-0"
        aria-hidden
      />
      <Text textStyle="200-bold" color={isPending ? "primary.900" : "neutral.600"}>
        {state === "resubmit"
          ? t("{done} of {total} resubmitted", { done, total })
          : t("{done} of {total} submitted", { done, total })}
      </Text>
      <EllipsisDivider color="neutral.700" width="0.1875rem" height="0.1875rem" />
      <Text textStyle="200" color="neutral.700">
        {statusCounts.map(({ status, count }) => `${count} ${statusLabels[status]}`).join(", ")}
      </Text>
    </Flex>
  );
};

export default TaskProgress;
