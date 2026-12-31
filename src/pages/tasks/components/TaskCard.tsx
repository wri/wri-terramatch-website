import { Box, Flex, Text } from "@chakra-ui/react";
import { useT } from "@transifex/react";
import { FC, useCallback } from "react";
import Twemoji from "react-twemoji";

import { useDate } from "@/hooks/useDate";
import { EMPTY_REPORT_FILTERS } from "@/pages/reports/components/reportFilter.constants";
import { getReportsIndexUrl } from "@/pages/reports/reportIndex.utils";
import { getReportingPeriod, toDueDate } from "@/pages/reports/reportPeriodFilter";
import Button from "@/redesignComponents/actions/Buttons/Button/Button";
import { countryCodeToFlag } from "@/redesignComponents/content/headers/PageHeaders/ProjectHeader/projectHeader.utils";
import { ProjectIcon, ReportsIcon } from "@/redesignComponents/foundations/Icons";
import EllipsisDivider from "@/redesignComponents/miscellaneous/Dividers/EllipsisDivider";
import SimpleDivider from "@/redesignComponents/miscellaneous/Dividers/SimpleDivider";
import Avatar from "@/redesignComponents/navigation/Avatar/Avatar";
import { useRouter } from "@/router/useRouter";
import { trackTaskActionClicked } from "@/utils/analytics/tasksAnalytics";
import {
  getUserTaskProgress,
  getUserTaskSection,
  UserTask,
  UserTaskReportStatus,
  UserTaskSection,
  UserTaskState
} from "@/utils/userTasks";

import { getTaskTitle } from "../taskLabels";
import { getTaskCategoryLabels } from "../tasksFilters";
import TaskDueDateTag from "./TaskDueDateTag";
import TaskProgress from "./TaskProgress";

const CARD_STYLES: Record<UserTaskSection, { bg: string; borderLeftColor: string }> = {
  pending: { bg: "neutral.100", borderLeftColor: "primary.300" },
  "no-action-required": { bg: "neutral.100", borderLeftColor: "neutral.300" },
  completed: { bg: "neutral.300", borderLeftColor: "transparent" }
};

/** The report statuses that the reports index opens on for each state. */
const REPORT_STATUSES_BY_STATE: Record<UserTaskState, UserTaskReportStatus[]> = {
  submit: ["due", "draft"],
  resubmit: ["information-required"],
  "in-review": ["pending-approval"],
  "update-in-review": [],
  approved: ["approved"]
};

/** Keeps the small avatar round, with initials that fit inside it. */
const AVATAR_CLASS_NAME = "!flex shrink-0 !border-0 [&_[data-part=fallback]]:!text-[0.5625rem]";

type TaskCardProps = {
  task: UserTask;
  countryName: string;
};

const TaskCard: FC<TaskCardProps> = ({ task, countryName }) => {
  const t = useT();
  const router = useRouter();
  const { format } = useDate();
  const { projectUuid, projectName, country, periodStartAt, dueAt, sentBy } = task;
  const section = getUserTaskSection(task);
  const progress = getUserTaskProgress(task);
  const dueDate = toDueDate(dueAt);
  const senderName = `${sentBy.firstName} ${sentBy.lastName}`;

  const openReports = useCallback(() => {
    trackTaskActionClicked(task, "view_reports");
    const period = getReportingPeriod(dueAt);
    router.push(
      getReportsIndexUrl("project", projectUuid, {
        filters: {
          ...EMPTY_REPORT_FILTERS,
          statuses: REPORT_STATUSES_BY_STATE[progress.state],
          updateStatuses: progress.state === "update-in-review" ? ["pending-approval"] : [],
          dueMonth: period?.month ?? "",
          dueYear: period?.year ?? ""
        }
      })
    );
  }, [dueAt, progress.state, projectUuid, router, task]);

  return (
    <Flex
      as="li"
      alignItems="center"
      justifyContent="space-between"
      flexWrap="wrap"
      gap={4}
      borderRadius="0.25rem"
      borderLeftWidth="0.25rem"
      borderLeftStyle="solid"
      paddingLeft={5}
      paddingRight={7}
      paddingY={3}
      {...CARD_STYLES[section]}
    >
      <Flex direction="column" alignItems="flex-start" gap={2} minWidth={0}>
        <Box
          bg="neutral.200"
          borderWidth="0.0625rem"
          borderColor="neutral.300"
          borderRadius="full"
          paddingX={2}
          paddingY={0.5}
        >
          <Text textStyle="200" color="neutral.800">
            {getTaskCategoryLabels(t)[task.category]}
          </Text>
        </Box>
        <Text as="h3" textStyle="300-bold" color="primary.900">
          {getTaskTitle(t, progress, format(dueDate, "LLLL yyyy"), format(dueDate))}
        </Text>
        <Flex alignItems="center" flexWrap="wrap" columnGap={2} rowGap={1} color="neutral.700">
          <Flex alignItems="center" gap={1}>
            <ProjectIcon boxSize="0.625rem" />
            <Text textStyle="200" color="neutral.700">
              {projectName}
            </Text>
          </Flex>
          <EllipsisDivider color="neutral.700" width="0.1875rem" height="0.1875rem" />
          <Flex alignItems="center" gap={1}>
            <Twemoji options={{ className: "h-2.5 w-2.5" }}>{countryCodeToFlag(country)}</Twemoji>
            <Text textStyle="200" color="neutral.700">
              {countryName}
            </Text>
          </Flex>
          <EllipsisDivider color="neutral.700" width="0.1875rem" height="0.1875rem" />
          <Flex alignItems="center" gap={1}>
            <ReportsIcon boxSize="0.625rem" />
            <Text textStyle="200" color="neutral.700">
              {`${format(toDueDate(periodStartAt), "LLL")}-${format(dueDate, "LLL yyyy")}`}
            </Text>
          </Flex>
        </Flex>
        <Flex alignItems="center" gap={1}>
          <Avatar
            name={senderName}
            src={sentBy.avatarUrl ?? undefined}
            customSize="1.375rem"
            className={AVATAR_CLASS_NAME}
            ariaLabel={t("Avatar of {name}", { name: senderName })}
          />
          <Text textStyle="200" color="primary.900">
            {`${senderName}, ${sentBy.role}`}
          </Text>
        </Flex>
        <TaskProgress progress={progress} isPending={section === "pending"} />
      </Flex>
      <Flex alignItems="center" gap={3} flexShrink={0}>
        <TaskDueDateTag dueAt={dueAt} lastSubmittedAt={task.lastSubmittedAt} section={section} />
        <SimpleDivider variant="vertical" height="1.875rem" backgroundColor="neutral.400" />
        <Button size="small" variant={section === "completed" ? "secondary" : "primary"} onClick={openReports}>
          {t("View Reports")}
        </Button>
      </Flex>
    </Flex>
  );
};

export default TaskCard;
