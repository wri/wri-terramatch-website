import { useMemo } from "react";

import { MOCK_USER_TASKS } from "@/constants/mockUserTasks";
import { getUserTaskSection, isUserTaskCleared, UserTask } from "@/utils/userTasks";

export type UserTasks = {
  tasks: UserTask[];
  pendingCount: number;
};

/**
 * TODO TM-4329: the tasks are mocked. Replace MOCK_USER_TASKS with the user tasks connection, which the
 * websocket keeps up to date, once the BE provides it.
 */
export const useUserTasks = (): UserTasks =>
  useMemo(() => {
    const now = new Date();
    const tasks = MOCK_USER_TASKS.filter(task => !isUserTaskCleared(task, now));
    return { tasks, pendingCount: tasks.filter(task => getUserTaskSection(task) === "pending").length };
  }, []);
