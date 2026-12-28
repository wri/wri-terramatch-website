import { Flex, Text } from "@chakra-ui/react";
import { useT } from "@transifex/react";
import { FC } from "react";

import { useDate } from "@/hooks/useDate";
import { isReportingPeriodDueDatePast } from "@/pages/reports/reportIndex.utils";
import { toDueDate } from "@/pages/reports/reportPeriodFilter";
import FeedbackTag from "@/redesignComponents/actions/Tags/FeedbackTag/FeedbackTag";
import { DueIcon } from "@/redesignComponents/foundations/Icons";

type ReportTaskDetailsProps = {
  dueAt: string | null;
  needsActionCount: number;
};

/** The due date tag and the "Needs Action (X)" count of a reporting task. */
const ReportTaskDetails: FC<ReportTaskDetailsProps> = ({ dueAt, needsActionCount }) => {
  const t = useT();
  const { format } = useDate();
  const dueDate = toDueDate(dueAt);
  const isOverdue = dueAt != null && isReportingPeriodDueDatePast(dueAt);

  return (
    <Flex alignItems="center" justifyContent="space-between" flexWrap="wrap" gap={2} marginTop={2}>
      {dueDate != null && (
        <FeedbackTag
          type={isOverdue ? "error" : "info-white"}
          label={format(dueDate)}
          icon={
            <Flex alignItems="center">
              <DueIcon color={isOverdue ? "error.500" : undefined} />
              <Text textStyle="200">
                {isOverdue ? t("Overdue:") : t("Due:")}
                {"\u00A0"}
              </Text>
            </Flex>
          }
        />
      )}
      <Text textStyle="300" color="neutral.900" className="whitespace-nowrap">
        {`${t("Needs Action")} `}
        <Text as="span" textStyle="300-bold">{`(${needsActionCount})`}</Text>
      </Text>
    </Flex>
  );
};

export default ReportTaskDetails;
