import { Flex, Text } from "@chakra-ui/react";
import { useT } from "@transifex/react";
import { startOfDay } from "date-fns";
import { FC } from "react";

import { useDate } from "@/hooks/useDate";
import { toDueDate } from "@/pages/reports/reportPeriodFilter";
import FeedbackTag from "@/redesignComponents/actions/Tags/FeedbackTag/FeedbackTag";
import { DueIcon } from "@/redesignComponents/foundations/Icons";
import { UserTask, UserTaskSection } from "@/utils/userTasks";

type TaskDueDateTagProps = Pick<UserTask, "dueAt" | "lastSubmittedAt"> & {
  section: UserTaskSection;
};

/** When the task is due, or when its reports were last submitted once they are all approved. */
const TaskDueDateTag: FC<TaskDueDateTagProps> = ({ dueAt, lastSubmittedAt, section }) => {
  const t = useT();
  const { format } = useDate();

  if (section === "completed") {
    return lastSubmittedAt == null ? null : <FeedbackTag type="info-grey" label={format(toDueDate(lastSubmittedAt))} />;
  }

  const dueDate = toDueDate(dueAt);
  const isOverdue = section === "pending" && dueDate != null && dueDate < startOfDay(new Date());

  return (
    <FeedbackTag
      type={isOverdue ? "error" : "info-white"}
      label={format(dueDate)}
      icon={
        <Flex alignItems="center" gap={1}>
          <DueIcon boxSize={3} color={isOverdue ? "error.500" : "neutral.900"} />
          {isOverdue && (
            <Text textStyle="200" color="error.900">
              {t("Overdue:")}
              {"\u00A0"}
            </Text>
          )}
        </Flex>
      }
    />
  );
};

export default TaskDueDateTag;
