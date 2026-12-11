import { ProjectMetaDto } from "@/generated/v3/entityService/entityServiceSchemas";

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
