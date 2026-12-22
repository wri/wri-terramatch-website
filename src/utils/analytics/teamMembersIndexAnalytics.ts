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
    /**
     * Sends `index_filter_applied` when the filter value changed. A null value means the filter was removed, and
     * `clearedAll` sends a single `cleared_all` event instead. Each team members table has a single filter.
     */
    trackFilterChanged: ({
      filterField,
      previous,
      next,
      clearedAll
    }: {
      filterField: TeamMembersIndexFilterField;
      previous: string | null;
      next: string | null;
      clearedAll: boolean;
    }) => {
      if (next === previous) return;

      if (clearedAll) {
        track("index_filter_applied", {
          filter_field: "all",
          filter_action: "cleared_all",
          is_default_filter: false,
          active_filter_count: 0
        });
        return;
      }

      track("index_filter_applied", {
        filter_field: filterField,
        filter_value: next,
        is_default_filter: false,
        filter_action: next == null ? "removed" : "applied",
        active_filter_count: next == null ? 0 : 1
      });
    },

    trackSortApplied: ({ key, order }: SortColumn) => {
      const sortField = SORT_FIELD_BY_COLUMN[key];
      // An empty order means the sort was removed, which is not a sort choice.
      if (sortField == null || order === "") return;

      track("index_sort_applied", { sort_field: sortField, sort_direction: order === "desc" ? "desc" : "asc" });
    },

    trackSearchUsed: (resultCount: number) => {
      track("index_search_used", { search_scope: "profile_name", result_count: resultCount });
    },

    trackRowActionClicked: ({
      actionType,
      entityId,
      status
    }: {
      actionType: TeamMembersIndexRowActionType;
      /** The team member's user uuid. */
      entityId: string | null;
      status: string;
    }) => {
      track("index_row_action_clicked", {
        action_type: actionType,
        entity_type: "team_member",
        entity_id: entityId,
        status
      });
    }
  };
};
