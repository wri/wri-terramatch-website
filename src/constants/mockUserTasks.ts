import { subDays } from "date-fns";
import { times } from "lodash";

import { UserTask, UserTaskReport, UserTaskSender } from "@/utils/userTasks";

const PROJECT_ADMIN_ROLE = "Project Admin";

const JEAN_PAUL: UserTaskSender = {
  firstName: "Jean Paul",
  lastName: "Habimana",
  role: PROJECT_ADMIN_ROLE,
  avatarUrl: null
};

const AMANI: UserTaskSender = { firstName: "Amani", lastName: "Wanjiru", role: PROJECT_ADMIN_ROLE, avatarUrl: null };

const DANIELA: UserTaskSender = { firstName: "Daniela", lastName: "Ortiz", role: PROJECT_ADMIN_ROLE, avatarUrl: null };

const BONDY_BAMBOO = {
  projectUuid: "mock-project-bondy-bamboo",
  projectName: "Bôndy Bamboo",
  country: "MDG",
  sentBy: JEAN_PAUL
};

const FAJA_LOBI = {
  projectUuid: "mock-project-faja-lobi",
  projectName: "Faja Lobi Reforestation Project",
  country: "COD",
  sentBy: AMANI
};

const GREENING_AUSTRALIA = {
  projectUuid: "mock-project-greening-australia",
  projectName: "Greening Australia PPC Project",
  country: "AUS",
  sentBy: DANIELA
};

const mockReports = (
  count: number,
  status: UserTaskReport["status"],
  updateRequestStatus: UserTaskReport["updateRequestStatus"] = null
): UserTaskReport[] => times(count, index => ({ uuid: `mock-report-${status}-${index}`, status, updateRequestStatus }));

const daysAgo = (days: number) => subDays(new Date(), days).toISOString();

/** Placeholder tasks with the fields the page needs from the BE, one for each state in the design. */
export const MOCK_USER_TASKS: UserTask[] = [
  {
    ...BONDY_BAMBOO,
    uuid: "mock-task-resubmit",
    category: "reports",
    periodStartAt: "2026-01-01",
    dueAt: "2026-07-31",
    lastSubmittedAt: "2026-07-20",
    completedAt: null,
    reports: mockReports(4, "information-required")
  },
  {
    ...FAJA_LOBI,
    uuid: "mock-task-submit",
    category: "reports",
    periodStartAt: "2026-08-01",
    dueAt: "2026-12-31",
    lastSubmittedAt: "2026-12-10",
    completedAt: null,
    reports: [
      ...mockReports(4, "due"),
      ...mockReports(2, "draft"),
      ...mockReports(1, "pending-approval"),
      ...mockReports(1, "approved")
    ]
  },
  {
    ...GREENING_AUSTRALIA,
    uuid: "mock-task-in-review",
    category: "reports",
    periodStartAt: "2026-08-01",
    dueAt: "2026-12-31",
    lastSubmittedAt: "2026-12-15",
    completedAt: null,
    reports: mockReports(8, "pending-approval")
  },
  {
    ...BONDY_BAMBOO,
    uuid: "mock-task-update-in-review",
    category: "reports",
    periodStartAt: "2026-08-01",
    dueAt: "2026-12-31",
    lastSubmittedAt: "2026-12-12",
    completedAt: null,
    reports: [...mockReports(2, "approved", "pending-approval"), ...mockReports(2, "approved")]
  },
  {
    ...FAJA_LOBI,
    uuid: "mock-task-approved-faja-lobi",
    category: "reports",
    periodStartAt: "2026-01-01",
    dueAt: "2026-07-31",
    lastSubmittedAt: "2026-07-01",
    completedAt: daysAgo(5),
    reports: mockReports(8, "approved")
  },
  {
    ...GREENING_AUSTRALIA,
    uuid: "mock-task-approved-greening-australia",
    category: "reports",
    periodStartAt: "2026-01-01",
    dueAt: "2026-07-31",
    lastSubmittedAt: "2026-06-26",
    completedAt: daysAgo(12),
    reports: mockReports(8, "approved")
  },
  {
    ...BONDY_BAMBOO,
    uuid: "mock-task-approved-bondy-bamboo",
    category: "reports",
    periodStartAt: "2025-08-01",
    dueAt: "2025-12-31",
    lastSubmittedAt: "2025-12-20",
    completedAt: daysAgo(30),
    reports: mockReports(4, "approved")
  }
];
