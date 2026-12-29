import { sumBy } from "lodash";

export const USER_TASK_CATEGORIES = [
  "applications",
  "organization-management",
  "polygons",
  "profiles",
  "reports"
] as const;

export type UserTaskCategory = (typeof USER_TASK_CATEGORIES)[number];

/** The order the reports of a task are broken down in. */
export const USER_TASK_REPORT_STATUSES = [
  "information-required",
  "due",
  "draft",
  "pending-approval",
  "approved"
] as const;

export type UserTaskReportStatus = (typeof USER_TASK_REPORT_STATUSES)[number];

export const USER_TASK_SECTIONS = ["pending", "no-action-required", "completed"] as const;

export type UserTaskSection = (typeof USER_TASK_SECTIONS)[number];

export type UserTaskSender = {
  firstName: string;
  lastName: string;
  role: string;
  avatarUrl: string | null;
};

export type UserTaskReport = {
  uuid: string;
  status: UserTaskReportStatus;
  updateRequestStatus: Exclude<UserTaskReportStatus, "due"> | null;
};

/** The reports a project has to deliver for a reporting period, as a task for the user in view. */
export type UserTask = {
  uuid: string;
  category: UserTaskCategory;
  projectUuid: string;
  projectName: string;
  /** ISO 3166 alpha-3 code. */
  country: string;
  periodStartAt: string;
  dueAt: string;
  /** When the latest submitted report of the task was submitted. */
  lastSubmittedAt: string | null;
  /** When the last report of the task was approved. */
  completedAt: string | null;
  sentBy: UserTaskSender;
  reports: UserTaskReport[];
};

/** What the reports of a task are waiting for, which decides its section and its wording. */
export type UserTaskState = "submit" | "resubmit" | "in-review" | "update-in-review" | "approved";

export type UserTaskProgress = {
  state: UserTaskState;
  done: number;
  total: number;
  statusCounts: { status: UserTaskReportStatus; count: number }[];
};

const COMPLETED_TASK_VISIBLE_DAYS = 60;
const DAY_IN_MS = 24 * 60 * 60 * 1000;

const SECTION_BY_STATE: Record<UserTaskState, UserTaskSection> = {
  submit: "pending",
  resubmit: "pending",
  "in-review": "no-action-required",
  "update-in-review": "no-action-required",
  approved: "completed"
};

/** The update request of a report only takes over once the report itself is approved. */
const getReportStatus = ({ status, updateRequestStatus }: UserTaskReport): UserTaskReportStatus =>
  status === "approved" ? updateRequestStatus ?? status : status;

const getState = (reports: UserTaskReport[]): UserTaskState => {
  const statuses = reports.map(getReportStatus);
  if (statuses.some(status => status === "due" || status === "draft")) return "submit";
  if (statuses.includes("information-required")) return "resubmit";
  if (reports.some(({ status }) => status === "pending-approval")) return "in-review";
  return statuses.includes("pending-approval") ? "update-in-review" : "approved";
};

export const getUserTaskProgress = ({ reports }: Pick<UserTask, "reports">): UserTaskProgress => {
  const state = getState(reports);
  // An update request review only concerns the reports that are being updated.
  const statuses = reports
    .map(getReportStatus)
    .filter(status => state !== "update-in-review" || status === "pending-approval");
  const statusCounts = USER_TASK_REPORT_STATUSES.map(status => ({
    status,
    count: statuses.filter(reportStatus => reportStatus === status).length
  })).filter(({ count }) => count > 0);

  return {
    state,
    done: sumBy(statusCounts, ({ status, count }) =>
      status === "pending-approval" || status === "approved" ? count : 0
    ),
    total: statuses.length,
    statusCounts
  };
};

export const getUserTaskSection = (task: Pick<UserTask, "reports">): UserTaskSection =>
  SECTION_BY_STATE[getState(task.reports)];

/** Completed tasks are cleared from the list some time after their last report was approved. */
export const isUserTaskCleared = (task: Pick<UserTask, "reports" | "completedAt">, now: Date): boolean =>
  getUserTaskSection(task) === "completed" &&
  task.completedAt != null &&
  now.getTime() - new Date(task.completedAt).getTime() > COMPLETED_TASK_VISIBLE_DAYS * DAY_IN_MS;
