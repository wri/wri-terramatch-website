import type { SortColumn } from "@/redesignComponents/dataDisplay/Table/tableUtils";
import { PageContext } from "@/utils/analytics/pageContext";
import { Ga4EventParams, ReportsIndexEventName, trackReportsIndexEvent } from "@/utils/ga4";

export type TeamMembersIndexFilterField = "role" | "status";
export type TeamMembersIndexRowActionType = "approve" | "reject" | "remove";

/** Maps the sortable team member table column keys to their GA4 `sort_field` value. */
const SORT_FIELD_BY_COLUMN: Partial<Record<string, string>> = {
  emailAddress: "email",
  fullName: "name",
  organisationName: "organisation",
  roleName: "role",
  status: "status"
};

/** GA4 tracking for a team members table, bound to the page_context of the page that shows it. */
export const createTeamMembersIndexAnalytics = (pageContext: PageContext) => {
  const track = (eventName: ReportsIndexEventName, params: Ga4EventParams): void => {
    trackReportsIndexEvent(eventName, { page_context: pageContext, ...params });
  };

  return {
    /** Sends `index_filter_applied` when the filter value changed. A null value means the filter was removed. */
    trackFilterChanged: ({
      filterField,
      previous,
      next
    }: {
      filterField: TeamMembersIndexFilterField;
      previous: string | null;
      next: string | null;
    }) => {
      if (next === previous) return;

      track("index_filter_applied", { filter_field: filterField, filter_value: next, is_default_filter: false });
    },

    trackSortApplied: ({ key, order }: SortColumn) => {
      const sortField = SORT_FIELD_BY_COLUMN[key];
      // An empty order means the sort was removed, which is not a sort choice.
      if (sortField == null || order === "") return;

      track("index_sort_applied", { sort_field: sortField });
    },

    trackSearchUsed: () => {
      track("index_search_used", { search_scope: "profile_name" });
    },

    trackRowActionClicked: ({ actionType, status }: { actionType: TeamMembersIndexRowActionType; status: string }) => {
      track("index_row_action_clicked", { action_type: actionType, entity_type: "team_member", status });
    }
  };
};
