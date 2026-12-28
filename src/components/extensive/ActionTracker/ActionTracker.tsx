import { useMemo } from "react";

import LoadingContainer from "@/components/generic/Loading/LoadingContainer";
import { useActions } from "@/connections/Action";
import { applicationsConnection } from "@/connections/Application";
import { useTasks } from "@/connections/Task";
import { useAllPages } from "@/hooks/useConnection";
import { useOnMount } from "@/hooks/useOnMount";
import ApiSlice from "@/store/apiSlice";

import ApplicationsCard from "./cards/ApplicationsCard";
import ProjectsCard from "./cards/ProjectsCard";
import ReportsCard from "./cards/ReportsCard";

const PROJECT_TARGETABLE_TYPES = ["projects"];
const REPORT_TASKS_LIMIT = 5;

const ActionTracker = () => {
  const [applicationsLoaded, applications] = useAllPages(applicationsConnection, {
    sortField: "updatedAt",
    sortDirection: "DESC"
  });

  const [, { data: actions, isLoading: isLoadingActions }] = useActions({});

  // The reports may have changed since the tasks were cached, so they're loaded again on every visit.
  useOnMount(() => ApiSlice.pruneCache("tasks"));
  const [tasksLoaded, { data: tasks, indexTotal: tasksTotal }] = useTasks({
    filter: { needsAction: true },
    sortField: "dueAt",
    sortDirection: "DESC",
    pageNumber: 1,
    pageSize: REPORT_TASKS_LIMIT
  });

  const projectActions = useMemo(
    () =>
      actions?.filter(item => {
        return PROJECT_TARGETABLE_TYPES.some(type => item.targetableType == type);
      }),
    [actions]
  );

  return (
    <LoadingContainer loading={!applicationsLoaded || isLoadingActions || !tasksLoaded}>
      <div className="grid w-full grid-cols-1 gap-8 md:grid-cols-3">
        <ApplicationsCard applications={applications} />
        <ProjectsCard actions={projectActions} />
        <ReportsCard tasks={tasks} total={tasksTotal} />
      </div>
    </LoadingContainer>
  );
};

export default ActionTracker;
