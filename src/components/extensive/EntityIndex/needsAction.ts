import { uniq } from "lodash";

export const ENTITY_NEEDS_ACTION_STATUSES = ["draft", "information-required"] as const;

// Approved items need action when their update is "Information Required". The Needs Action quick filter selects them
// by ticking Approved in Status together with this update status.
export const NEEDS_ACTION_UPDATE_STATUSES = ["information-required"] as const;

/**
 * How many items need action, and the statuses and update statuses to tick to show them all (in the filter order).
 */
export type NeedsActionSummary<S extends string = string, U extends string = string> = {
  count: number;
  statuses: S[];
  updateStatuses: U[];
};

/**
 * "Needs Action" is on while the ticked filters only select items that need action: any of the given statuses, and
 * the "Information Required" update, with or without Approved. Approved without that update, or any other update,
 * turns it off.
 */
export const isNeedsActionSelection = (
  needsActionStatuses: readonly string[],
  statuses: string[],
  updateStatuses: string[]
) =>
  (statuses.length > 0 || updateStatuses.length > 0) &&
  statuses.every(status => status === "approved" || needsActionStatuses.includes(status)) &&
  updateStatuses.every(status => status === NEEDS_ACTION_UPDATE_STATUSES[0]) &&
  (!statuses.includes("approved") || updateStatuses.length > 0);

/**
 * The statuses to match while "Needs Action" is on. The "Information Required" update selects approved items, so they
 * still match when Approved itself is unticked.
 */
export const getNeedsActionStatuses = <S extends string>(statuses: S[], updateStatuses: string[]): (S | "approved")[] =>
  updateStatuses.length === 0 ? statuses : uniq([...statuses, "approved" as const]);

export type EntityNeedsActionSummary = NeedsActionSummary<
  (typeof ENTITY_NEEDS_ACTION_STATUSES)[number] | "approved",
  (typeof NEEDS_ACTION_UPDATE_STATUSES)[number]
>;

export const isEntityNeedsActionSelection = (statuses: string[], updateStatuses: string[]) =>
  isNeedsActionSelection(ENTITY_NEEDS_ACTION_STATUSES, statuses, updateStatuses);
