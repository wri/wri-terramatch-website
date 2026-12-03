import { xor } from "lodash";

export const ENTITY_NEEDS_ACTION_STATUSES = ["draft", "information-required"] as const;

/** "Needs Action" stays on only while the ticked statuses are the ones it set. */
export const keepsNeedsAction = (needsAction: boolean, previousStatuses: string[], nextStatuses: string[]) =>
  needsAction && xor(previousStatuses, nextStatuses).length === 0;
