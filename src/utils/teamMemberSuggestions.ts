import type { ListItemProps } from "@/redesignComponents/navigation/Toolbar/ToolBar.type";

export const TEAM_MEMBER_SUGGESTION_LIMIT = 10;

type SuggestibleTeamMember = { fullName?: string | null; emailAddress?: string | null };

/**
 * Suggestions for a team member search: the names and emails that contain the query. Each text is offered once.
 */
export const getTeamMemberSuggestions = (
  members: ReadonlyArray<SuggestibleTeamMember> | undefined,
  query: string
): ListItemProps[] => {
  const queryValue = query.trim().toLowerCase();
  if (queryValue.length === 0) return [];

  const labels = new Map<string, string>();
  for (const { fullName, emailAddress } of members ?? []) {
    for (const label of [fullName, emailAddress]) {
      if (label == null || !label.toLowerCase().includes(queryValue)) continue;
      labels.set(label.toLowerCase(), label);
    }
  }

  return [...labels.values()].slice(0, TEAM_MEMBER_SUGGESTION_LIMIT).map(label => ({ id: label, label }));
};
