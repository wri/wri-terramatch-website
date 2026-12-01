import { ProjectMetaDto } from "@/generated/v3/entityService/entityServiceSchemas";

/** The per-project totals aggregated into the organization's key indicators. */
export type OrganisationProjectTotals = Pick<
  ProjectMetaDto,
  | "uuid"
  | "frameworkKey"
  | "treesPlantedCount"
  | "seedsPlantedCount"
  | "regeneratedTreesCount"
  | "treesGrownGoal"
  | "totalHectaresRestoredSum"
  | "totalHectaresRestoredGoal"
  | "totalJobsCreated"
  | "jobsCreatedGoal"
  | "combinedWorkdayCount"
>;
