import { useEffect, useMemo } from "react";

import { pruneEntityCache, useFullProject } from "@/connections/Entity";

import { calculateApprovedProjectAreaStats } from "./approvePolygonAreaStats";

export const useApprovedProjectAreaStats = (
  projectUuid: string | null | undefined,
  open: boolean,
  areaBeingApproved: number | undefined
) => {
  const [isProjectLoaded, { data: project }] = useFullProject({ id: projectUuid ?? "" });

  useEffect(() => {
    if (projectUuid != null && projectUuid !== "") {
      pruneEntityCache("projects", projectUuid);
    }
  }, [projectUuid, open]);

  return useMemo(() => {
    if (projectUuid == null || projectUuid === "" || !isProjectLoaded || project == null) return null;
    if (areaBeingApproved == null) return null;
    return calculateApprovedProjectAreaStats(
      project.totalHectaresRestoredGoal,
      project.totalHectaresRestoredSum,
      areaBeingApproved
    );
  }, [areaBeingApproved, isProjectLoaded, project, projectUuid]);
};
