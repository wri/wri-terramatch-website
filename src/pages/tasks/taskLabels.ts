import type { useT } from "@transifex/react";

import { UserTaskProgress, UserTaskReportStatus } from "@/utils/userTasks";

type Translate = ReturnType<typeof useT>;

export const getReportStatusLabels = (t: Translate): Record<UserTaskReportStatus, string> => ({
  "information-required": t("Information Required"),
  due: t("Due"),
  draft: t("Draft"),
  "pending-approval": t("Pending Approval"),
  approved: t("Approved")
});

/** What the user has to do for a task, or what it is waiting for. */
export const getTaskTitle = (
  t: Translate,
  { state, total }: UserTaskProgress,
  period: string,
  dueDate: string
): string => {
  switch (state) {
    case "submit":
      return t("Fill out and submit your reports for {period}, due {dueDate}.", { period, dueDate });
    case "resubmit":
      return t("Update your reports for {period}, based on reviewer feedback.", { period });
    case "in-review":
      return t("Report review in progress for {period}, due {dueDate}.", { period, dueDate });
    case "update-in-review":
      return total === 1
        ? t("Update request review in progress for 1 report for {period}.", { period })
        : t("Update request review in progress for {count} reports for {period}.", { count: total, period });
    case "approved":
      return t("Reports approved for {period}.", { period });
  }
};
