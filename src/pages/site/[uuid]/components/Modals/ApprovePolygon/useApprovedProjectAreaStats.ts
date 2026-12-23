import { useEffect, useMemo } from "react";

import { pruneEntityCache, useFullProject } from "@/connections/Entity";

import { calculateApprovedProjectAreaStats } from "./approvePolygonAreaStats";

export const useApprovedProjectAreaStats = (
  projectUuid: string | null | undefined,
  open: boolean,
  areaBeingApproved: number | undefined
) => {
  const hasProject = projectUuid != null && projectUuid !== "";
  const [isProjectLoaded, { data: project }] = useFullProject({ id: projectUuid ?? "", enabled: open && hasProject });

  useEffect(() => {
    if (open && hasProject) pruneEntityCache("projects", projectUuid);
  }, [hasProject, open, projectUuid]);

  return useMemo(() => {
    if (!hasProject || !isProjectLoaded || project == null) return null;
    if (areaBeingApproved == null) return null;
    return calculateApprovedProjectAreaStats(
      project.totalHectaresRestoredGoal,
      project.totalHectaresRestoredSum,
      areaBeingApproved
    );
  }, [areaBeingApproved, hasProject, isProjectLoaded, project]);
};
