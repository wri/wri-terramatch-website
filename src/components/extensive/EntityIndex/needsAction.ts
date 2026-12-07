export const ENTITY_NEEDS_ACTION_STATUSES = ["draft", "information-required"] as const;
export type EntityNeedsActionStatus = (typeof ENTITY_NEEDS_ACTION_STATUSES)[number];

/** How many items need action, and which of the needs action statuses they have (in the Status filter order). */
export type NeedsActionSummary<S extends string = string> = { count: number; statuses: S[] };

/** "Needs Action" is on while every ticked status is one that needs action. */
export const isEntityNeedsActionSelection = (statuses: string[]) =>
  statuses.length > 0 && statuses.every(status => (ENTITY_NEEDS_ACTION_STATUSES as readonly string[]).includes(status));
