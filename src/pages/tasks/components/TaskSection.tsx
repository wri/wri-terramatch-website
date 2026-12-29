import { Flex, Text } from "@chakra-ui/react";
import { FC } from "react";

import { UserTask } from "@/utils/userTasks";

import { TasksFilterOption } from "../tasksFilters";
import TaskCard from "./TaskCard";

type TaskSectionProps = {
  title: string;
  tasks: UserTask[];
  countryOptions: TasksFilterOption[];
};

const TaskSection: FC<TaskSectionProps> = ({ title, tasks, countryOptions }) => (
  <Flex as="section" direction="column" gap={3}>
    <Text as="h2" textStyle="400-bold" color="primary.900">
      {title}
    </Text>
    <Flex as="ul" direction="column" gap={2}>
      {tasks.map(task => (
        <TaskCard
          key={task.uuid}
          task={task}
          countryName={countryOptions.find(({ value }) => value === task.country)?.title ?? task.country}
        />
      ))}
    </Flex>
  </Flex>
);

export default TaskSection;
